import { ASN1 } from "./asn1";
import { derToPem, utf8ToBytes } from "./encoding";
import { exportKey } from "./keys";

const EC_BYTE_LENGTH = {
    "P-256": 32,
    "P-384": 48,
    "P-521": 66,
};

export async function createCsr(keyInfo, commonName, domains) {
    const { S, V } = ASN1;
    const publicKey = exportKey(keyInfo, true, 2);

    const alternativeNames = S(0x30);

    for (const domain of domains) {
        alternativeNames.push(V(0x82, utf8ToBytes(domain)));
    }

    const subject = S(
        0x30,
        S(
            0x31,
            S(
                0x30,
                V(0x06, ASN1.oidToBytes("2.5.4.3")),
                V(0x0c, utf8ToBytes(commonName)),
            ),
        ),
    );

    const extensions = S(
        0xa0,
        S(
            0x30,
            V(0x06, ASN1.oidToBytes("1.2.840.113549.1.9.14")),
            S(
                0x31,
                S(
                    0x30,
                    S(
                        0x30,
                        V(0x06, ASN1.oidToBytes("2.5.29.17")),
                        V(0x04, alternativeNames.toBytes()),
                    ),
                ),
            ),
        ),
    );

    const body = S(0x30, V(0x02, new Uint8Array([0])), subject, publicKey, extensions);
    const bodyBytes = body.toBytes();

    const algorithm = keyInfo.type === "RSA" ? { name: "RSASSA-PKCS1-v1_5" } : { name: "ECDSA", hash: "SHA-256" };

    let signature = new Uint8Array(await crypto.subtle.sign(algorithm, keyInfo.key, bodyBytes));

    if (keyInfo.type === "ECC") {
        const size = EC_BYTE_LENGTH[keyInfo.type2] || keyInfo.param.x.length;

        signature = S(
            0x30,
            V(0x02, signature.slice(0, size)),
            V(0x02, signature.slice(size)),
        ).toBytes();
    }

    const algorithmIdentifier = S(
        0x30,
        V(0x06, ASN1.oidToBytes(ASN1.OID[`SHA256_${keyInfo.type}`])),
        keyInfo.type === "RSA" ? V(0x05, new Uint8Array()) : null,
    );

    const request = S(0x30, body, algorithmIdentifier, V(0x03, signature));

    return derToPem("CERTIFICATE REQUEST", request.toBytes());
}
