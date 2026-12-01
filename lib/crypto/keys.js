import { ASN1 } from "./asn1";
import { base64UrlToBytes, bytesToBase64Url, derToPem } from "./encoding";

const EC_BYTE_LENGTH = {
    "P-256": 32,
    "P-384": 48,
    "P-521": 66,
};

export const KEY_TYPES = {
    ECC: { type2: "P-256", label: "ECC P-256" },
    RSA: { type2: "2048", label: "RSA 2048" },
};

function leftPad(bytes, length) {
    if (bytes.length >= length) return bytes.slice(bytes.length - length);

    const padded = new Uint8Array(length);

    padded.set(bytes, length - bytes.length);

    return padded;
}

export function publicKeyJwk(info) {
    const param = info.param;

    if (info.type === "RSA") {
        return {
            e: bytesToBase64Url(param.e),
            kty: "RSA",
            n: bytesToBase64Url(param.n),
        };
    }

    if (info.type === "ECC") {
        return {
            crv: info.type2,
            kty: "EC",
            x: bytesToBase64Url(leftPad(param.x, EC_BYTE_LENGTH[info.type2])),
            y: bytesToBase64Url(leftPad(param.y, EC_BYTE_LENGTH[info.type2])),
        };
    }

    throw new Error(`不支持的密钥类型：${info.type}`);
}

export function exportKey(info, publicOnly = false, returnType = 0) {
    const { S, V } = ASN1;
    let param = info.param;

    let type = param && info.type;
    let type2 = info.type2;

    if (!param) {
        if (!info.kty) throw new Error("密钥导出失败：无法识别的密钥。");

        type = info.kty === "EC" ? "ECC" : info.kty;
        if (type === "ECC") type2 = info.crv;
    }

    const fields = type === "ECC" ? ["x", "y", "d"] : ["n", "e", "d", "p", "q", "dp", "dq", "qi"];

    if (!param) {
        param = {};

        for (const field of fields) {
            const value = info[field];

            if (value) param[field] = base64UrlToBytes(value);
        }
    }

    const usePrivate = !publicOnly && param.d;

    let bytes;

    if (type === "RSA") {
        const asn1 = S(0x30, V(0x02, param.n), V(0x02, param.e));

        if (usePrivate) {
            asn1.sub.unshift(V(0x02, new Uint8Array([0])));

            for (let i = 2; i < fields.length; i++) {
                asn1.push(V(0x02, param[fields[i]]));
            }
        }

        bytes = asn1.toBytes();
    } else if (type === "ECC") {
        const x = leftPad(param.x, EC_BYTE_LENGTH[type2]);
        const y = leftPad(param.y, EC_BYTE_LENGTH[type2]);
        const publicBytes = new Uint8Array(1 + x.length * 2);

        publicBytes[0] = 0x04;
        publicBytes.set(x, 1);
        publicBytes.set(y, 1 + x.length);

        if (usePrivate) {
            bytes = S(
                0x30,
                V(0x02, new Uint8Array([1])),
                V(0x04, leftPad(param.d, EC_BYTE_LENGTH[type2])),
                S(0xa1, V(0x03, publicBytes)),
            ).toBytes();
        } else {
            bytes = publicBytes;
        }
    } else {
        throw new Error(`密钥导出失败：${type}`);
    }

    const algorithm = S(
        0x30,
        V(0x06, ASN1.oidToBytes(ASN1.OID[type])),
        type === "RSA" ? V(0x05, new Uint8Array()) : V(0x06, ASN1.oidToBytes(ASN1.OID[type2])),
    );

    let keyAsn1;

    if (usePrivate) {
        keyAsn1 = S(0x30, V(0x02, new Uint8Array([0])), algorithm, V(0x04, bytes));
    } else {
        keyAsn1 = S(0x30, algorithm, V(0x03, bytes));
    }

    if (returnType === 2) return keyAsn1;

    const encoded = keyAsn1.toBytes();

    if (returnType === 1) return encoded;

    return derToPem(usePrivate ? "PRIVATE KEY" : "PUBLIC KEY", encoded);
}

export async function parseKey(pem, { mustBePrivate = false } = {}) {
    const match = /BEGIN\s*(RSA|EC)?\s*(PUBLIC|PRIVATE)\s*KEY/.exec(pem);

    if (!match) throw new Error("不是 RSA 或 ECC 密钥。");

    const type = match[1] === "EC" ? "ECC" : match[1] || "";
    const isPKCS1 = Boolean(match[1]);
    const isPublic = match[2] === "PUBLIC";

    if (isPublic && mustBePrivate) throw new Error("这里需要一个私钥。");

    const info = {
        pem,
        isPKCS1,
        hasPrivate: !isPublic,
    };

    let asn1 = ASN1.parsePem(pem);
    let paramAsn1;

    if (isPKCS1) {
        if (type === "RSA") {
            paramAsn1 = asn1;
        } else {
            if (isPublic) throw new Error("不支持 ECC PKCS#1 公钥。");

            info.type = "ECC";
            info.type2 = ASN1.OID[asn1.sub[2].sub[0].oid] || "";
            paramAsn1 = asn1;
        }
    } else {
        const index = isPublic ? 0 : 1;
        const oid = asn1.sub[index].sub[0].oid;
        const oid2 = asn1.sub[index].sub[1].oid;

        info.type = ASN1.OID[oid] || "";
        info.type2 = ASN1.OID[oid2] || "";

        if (info.type === "ECC" && isPublic) {
            paramAsn1 = asn1;
        } else {
            paramAsn1 = new ASN1().parse(asn1.sub[index + 1].bytes);
        }
    }

    info.type = info.type || type;

    if (info.type === "RSA") {
        const index = isPublic ? 0 : 1;

        info.param = {
            n: paramAsn1.sub[index].bytes,
            e: paramAsn1.sub[index + 1].bytes,
            d: isPublic ? null : paramAsn1.sub[index + 2].bytes,
        };

        const fields = ["p", "q", "dp", "dq", "qi"];

        for (let i = 0; i < fields.length; i++) {
            info.param[fields[i]] = isPublic ? null : paramAsn1.sub[index + 3 + i].bytes;
        }

        info.type2 = String(info.param.n.length * 8);
    } else if (info.type === "ECC") {
        if (!ASN1.OID[info.type2]) {
            throw new Error("只支持 P-256 / P-384 / P-521 曲线的 ECC 密钥。");
        }

        let point;

        if (isPublic) {
            point = paramAsn1.sub[1].bytes;
        } else {
            const index = isPKCS1 ? 3 : 2;

            point = paramAsn1.sub[index].sub[0].bytes;
        }

        if (point[0] !== 0x04) throw new Error(`不支持的 ECC 公钥格式：${point[0]}`);

        const size = EC_BYTE_LENGTH[info.type2];

        info.param = {
            x: leftPad(point.slice(1, 1 + size), size),
            y: leftPad(point.slice(1 + size), size),
            d: isPublic ? null : leftPad(paramAsn1.sub[1].bytes, size),
        };
    } else {
        throw new Error(`不支持的密钥类型：${info.type || "未知"}`);
    }

    const algorithm =
        info.type === "RSA"
            ? {
                  name: "RSASSA-PKCS1-v1_5",
                  modulusLength: Number(info.type2),
                  publicExponent: new Uint8Array(info.param.e),
                  hash: "SHA-256",
              }
            : { name: "ECDSA", namedCurve: info.type2 };

    const jwk =
        info.type === "RSA"
            ? { kty: "RSA", alg: "RS256", ext: true, key_ops: [isPublic ? "verify" : "sign"] }
            : { kty: "EC", crv: info.type2, ext: true, key_ops: [isPublic ? "verify" : "sign"] };

    for (const key of Object.keys(info.param)) {
        const value = info.param[key];

        if (value) {
            const needsPadding =
                info.type === "ECC" && (key === "x" || key === "y" || key === "d");

            jwk[key] = bytesToBase64Url(
                needsPadding ? leftPad(value, EC_BYTE_LENGTH[info.type2]) : value,
            );
        }
    }

    try {
        info.key = await crypto.subtle.importKey(
            "jwk",
            jwk,
            algorithm,
            true,
            [isPublic ? "verify" : "sign"],
        );
    } catch (error) {
        throw new Error(`密钥转换为 CryptoKey 失败：${error.message}`);
    }

    return info;
}

export async function generateKey(type = "ECC", type2) {
    const curve = type2 || KEY_TYPES[type]?.type2;

    if (!curve) throw new Error(`不支持的密钥类型：${type}`);

    const algorithm =
        type === "RSA"
            ? {
                  name: "RSASSA-PKCS1-v1_5",
                  modulusLength: Number(curve),
                  publicExponent: new Uint8Array([1, 0, 1]),
                  hash: "SHA-256",
              }
            : { name: "ECDSA", namedCurve: curve };

    let pair;

    try {
        pair = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
    } catch (error) {
        throw new Error(`浏览器无法生成 ${algorithm.name} 密钥：${error.message}`);
    }

    const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
    const pem = exportKey(jwk);

    return parseKey(pem, { mustBePrivate: true });
}
