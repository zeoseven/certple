export function utf8ToBytes(value) {
    return new TextEncoder().encode(value);
}

export function bytesToUtf8(bytes) {
    return new TextDecoder().decode(bytes);
}

export function bytesToBase64(value) {
    const bytes = typeof value === "string" ? utf8ToBytes(value) : value;
    let binary = "";
    const chunk = 0x8000;

    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }

    return btoa(binary);
}

export function base64ToBytes(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    return bytes;
}

export function bytesToBase64Url(value) {
    return bytesToBase64(value)
        .replace(/\//g, "_")
        .replace(/\+/g, "-")
        .replace(/=/g, "");
}

export function base64UrlToBytes(value) {
    let base64 = value.replace(/_/g, "/").replace(/-/g, "+");

    while (base64.length % 4) base64 += "=";

    return base64ToBytes(base64);
}

export function jsonToBase64Url(value) {
    return bytesToBase64Url(utf8ToBytes(JSON.stringify(value)));
}

export function pemToDer(pem) {
    const match = /-----BEGIN [^-]+-----([\s\S]+?)-----END [^-]+-----/.exec(pem);
    const body = (match ? match[1] : pem).replace(/\s+/g, "");

    if (!body) throw new Error("不是有效的 PEM 文本。");

    return base64ToBytes(body);
}

export function derToPem(label, bytes) {
    const base64 = bytesToBase64(bytes).replace(/(.{64})/g, "$1\n").trim();

    return `-----BEGIN ${label}-----\n${base64}\n-----END ${label}-----`;
}

export async function sha256(value) {
    const bytes = typeof value === "string" ? utf8ToBytes(value) : value;

    return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}
