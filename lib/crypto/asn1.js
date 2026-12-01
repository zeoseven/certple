import { bytesToUtf8, pemToDer } from "./encoding";

const TAG_NAMES = {
    "01": "BOOLEAN",
    "02": "INTEGER",
    "03": "BIT_STRING",
    "04": "OCTET_STRING",
    "05": "NULL",
    "06": "OID",
    "0C": "UTF8String",
    "13": "Printable_String",
    "17": "UTCTime",
    "18": "GeneralizedTime",
    "30": "SEQUENCE",
    "31": "SET",
};

const OID = {
    "1.2.840.113549.1.1.1": "RSA",
    "1.2.840.113549.1.1.11": "SHA256_RSA",
    "1.2.840.10045.2.1": "ECC",
    "1.2.840.10045.4.3.2": "SHA256_ECC",
    "1.2.840.10045.3.1.7": "P-256",
    "1.3.132.0.34": "P-384",
    "1.3.132.0.35": "P-521",
};

for (const key of Object.keys(OID)) {
    OID[OID[key]] = key;
}

function parseSize(pos, bytes) {
    const first = bytes[pos[0]++];

    let size = 0;

    if (first < 0x80) {
        size = first;
    } else if (first === 0x80) {
        size = -404;
    } else {
        for (let i = 0, len = first & 0x7f; i < len; i++) {
            size = size * 256 + bytes[pos[0]++];
        }
    }

    if (size < 0 || size > bytes.length - pos[0]) {
        throw new Error(`ASN.1 长度错误：${size}`);
    }

    return size;
}

function parseBlock(pos, bytes, sub = []) {
    while (pos[0] < bytes.length) {
        const start = pos[0];
        const item = new ASN1();
        const tag = bytes[pos[0]++];
        const size = parseSize(pos, bytes);

        if ((tag & 0x20) !== 0) {
            item.parse(bytes.slice(start, pos[0] + size));
        } else {
            let chunk = bytes.slice(pos[0], pos[0] + size);

            if ((tag === 0x02 || tag === 0x03) && chunk.length > 1 && chunk[0] === 0) {
                chunk = chunk.slice(1);
            }

            item.setTag(tag);
            item.setBytes(chunk);
        }

        sub.push(item);
        pos[0] += size;
    }

    return sub;
}

function oidToBytes(oid) {
    const parts = oid.split(".");
    const bytes = [];
    const first = +parts[0];
    const second = +parts[1];

    if (!/^[\d.]+$/.test(oid) || parts.length < 3 || first > 2 || first * 40 + second > 0xff) {
        throw new Error(`无效的 OID：${oid}`);
    }

    bytes.push(first * 40 + second);

    for (let i = 2; i < parts.length; i++) {
        let num = +parts[i];
        const bits = [];

        while (num >= 0x80) {
            bits.push(num % 0x80);
            num = Math.floor(num / 0x80);
        }

        bits.push(num);
        bits.reverse();

        for (let j = 0; j < bits.length; j++) {
            bytes.push(j === bits.length - 1 ? bits[j] : 0x80 + bits[j]);
        }
    }

    return new Uint8Array(bytes);
}

function oidToText(bytes) {
    const first = bytes[0];
    const firstArc = first < 80 ? (first < 40 ? 0 : 1) : 2;

    let text = `${firstArc}.${first - firstArc * 40}`;

    for (let i = 1; i < bytes.length; ) {
        let num = 0;

        while (i < bytes.length) {
            const bit = bytes[i++];

            num *= 0x80;

            if (bit >= 0x80) {
                num += bit - 0x80;
            } else {
                num += bit;
                break;
            }
        }

        text += `.${num}`;
    }

    return text;
}

export class ASN1 {
    constructor(tag, bytes) {
        this.sub = [];

        if (tag) this.setTag(tag);
        if (bytes) this.setBytes(bytes);
    }

    static S(tag, ...children) {
        const value = new ASN1(tag);

        for (const child of children) {
            if (child) value.push(child);
        }

        return value;
    }

    static V(tag, bytes) {
        return new ASN1(tag, bytes);
    }

    static OID = OID;

    static oidToBytes = oidToBytes;

    static parsePem(pem) {
        return new ASN1().parse(pemToDer(pem));
    }

    setTag(tag) {
        const hex = (tag < 16 ? "0" : "") + tag.toString(16).toUpperCase();

        this.tag = tag;
        this.tagTxt = hex;
        this.tagName = TAG_NAMES[hex] || `0x${hex}`;
    }

    setBytes(bytes) {
        if (bytes.length == null) throw new Error("ASN.1 内容不是字节数组。");

        if (this.tag === 0x06) this.oid = oidToText(bytes);
        if (this.tag === 0x0c || this.tag === 0x13) this.string = bytesToUtf8(bytes);

        this.bytes = bytes;
    }

    push(asn1) {
        if (!(asn1 instanceof ASN1)) throw new Error("只能加入 ASN.1 节点。");

        this.sub.push(asn1);

        return this;
    }

    parse(bytes) {
        const pos = [0];

        if ((bytes[0] & 0x20) === 0) throw new Error("ASN.1 顶层必须是 SEQUENCE。");

        this.setTag(bytes[pos[0]++]);

        const size = parseSize(pos, bytes);

        bytes = bytes.slice(pos[0], pos[0] + size);
        this.setBytes(bytes);
        parseBlock([0], bytes, this.sub);

        return this;
    }

    toBytes(innerOnly) {
        const chunks = [];
        let length = 0;

        if (this.sub.length) {
            for (const child of this.sub) {
                const bytes = child.toBytes();

                chunks.push(bytes);
                length += bytes.length;
            }
        } else if (this.bytes && this.bytes.length) {
            if ((this.tag === 0x02 && this.bytes[0] >= 0x80) || this.tag === 0x03) {
                chunks.push(new Uint8Array([0]));
                length++;
            }

            chunks.push(this.bytes);
            length += this.bytes.length;
        }

        if (!innerOnly) {
            const header = [];

            let num = length;

            if (num < 0x80) {
                header.push(num);
            } else {
                while (num > 0xff) {
                    header.push(num & 0xff);
                    num >>= 8;
                }

                header.push(num & 0xff);
                header.push(0x80 + header.length);
            }

            header.push(this.tag);
            header.reverse();
            chunks.unshift(new Uint8Array(header));
            length += header.length;
        }

        const output = new Uint8Array(length);

        let offset = 0;

        for (const chunk of chunks) {
            output.set(chunk, offset);
            offset += chunk.length;
        }

        return output;
    }
}

export { OID };
