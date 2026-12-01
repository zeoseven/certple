export const STORAGE_KEYS = {
    certificates: "q-manageDataPairs",
    accountKey: "q-acmeAccountKey",
    domainHistory: "q-domainArray",
    lastDomain: "x-q-domain",
    lastEmail: "x-q-email",
    inputDomains: "ACME_HTML_input_domains",
    inputEmail: "ACME_HTML_input_email",
};

export const CERTIFICATE_LIFETIME = 90 * 24 * 60 * 60 * 1000;

function storageAvailable() {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readString(key, fallback = "") {
    if (!storageAvailable()) return fallback;

    try {
        return localStorage.getItem(key) ?? fallback;
    } catch {
        return fallback;
    }
}

export function writeString(key, value) {
    if (!storageAvailable()) return;

    try {
        if (value === "" || value == null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
    } catch {
        /* 存储已满或不可用 */
    }
}

export function readJSON(key, fallback) {
    const raw = readString(key, "");

    if (!raw) return fallback;

    try {
        return JSON.parse(raw);
    } catch {
        return fallback;
    }
}

export function writeJSON(key, value) {
    writeString(key, JSON.stringify(value));
}

export function getCertificates() {
    const data = readJSON(STORAGE_KEYS.certificates, []);

    if (!Array.isArray(data)) return [];

    return data.filter((item) => item && typeof item === "object");
}

export function addCertificate(entry) {
    const certificates = getCertificates();

    certificates.push(entry);
    writeJSON(STORAGE_KEYS.certificates, certificates);

    return certificates;
}

export function removeCertificate(index) {
    const certificates = getCertificates();

    if (index < 0 || index >= certificates.length) return certificates;

    certificates.splice(index, 1);
    writeJSON(STORAGE_KEYS.certificates, certificates);

    return certificates;
}

export function getAccountKeyPem() {
    return readString(STORAGE_KEYS.accountKey);
}

export function saveAccountKeyPem(pem) {
    writeString(STORAGE_KEYS.accountKey, pem);
}

export function getDomainHistory() {
    const data = readJSON(STORAGE_KEYS.domainHistory, []);

    return Array.isArray(data) ? data.filter((item) => typeof item === "string") : [];
}

export function addDomainHistory(domain) {
    if (!domain) return;

    const history = getDomainHistory();

    if (history.includes(domain)) return;

    history.push(domain);
    writeJSON(STORAGE_KEYS.domainHistory, history);

    return history;
}

export function getLastInput() {
    return {
        domain: readString(STORAGE_KEYS.lastDomain),
        email: readString(STORAGE_KEYS.lastEmail),
    };
}

export function saveLastInput({ domain, email }) {
    writeString(STORAGE_KEYS.lastDomain, domain);
    writeString(STORAGE_KEYS.lastEmail, email);
}

export function exportData() {
    const data = {};

    for (const key of Object.values(STORAGE_KEYS)) {
        const value = readString(key, "");

        if (value) data[key] = value;
    }

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (key?.startsWith("ACME_HTML_") && !(key in data)) {
            data[key] = localStorage.getItem(key);
        }
    }

    return data;
}

export function importData(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw new Error("数据格式无效，应该是导出的 JSON 对象。");
    }

    for (const [key, value] of Object.entries(payload)) {
        if (typeof value !== "string") continue;

        localStorage.setItem(key, value);
    }
}

export function clearAllData() {
    localStorage.clear();
}

export function certificateExpiry(certificate) {
    const timestamp = new Date(certificate?.time || 0).getTime();

    if (!timestamp) return null;

    return timestamp + CERTIFICATE_LIFETIME;
}

export function remainingTime(expiresAt) {
    if (!expiresAt) return null;

    const remaining = expiresAt - Date.now();

    if (remaining <= 0) return { expired: true, text: "已过期", days: 0, hours: 0, minutes: 0 };

    const days = Math.floor(remaining / 86_400_000);
    const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
    const minutes = Math.floor((remaining % 3_600_000) / 60_000);

    return {
        expired: false,
        text: `${days} 天 ${hours} 小时 ${minutes} 分`,
        days,
        hours,
        minutes,
    };
}

export function downloadFile(filename, content, type = "text/plain") {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
}

export function safeFileName(domains) {
    const value = Array.isArray(domains) ? domains[0] : String(domains || "certificate");

    return value.replace(/^\*\./, "").replace(/[^\w.-]/g, "_");
}
