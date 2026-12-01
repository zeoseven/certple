export const ACME_DIRECTORY_URL = "https://acme-v02.api.letsencrypt.org/directory";

export function normalizeDomains(input) {
    const raw = String(input || "")
        .replace(/[，、\s]+/g, ",")
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);

    const domains = [];
    const seen = new Set();

    for (const domain of raw) {
        if (domain.includes("://") || /[/:;@?#]/.test(domain)) {
            throw new Error(`域名格式无效：${domain}`);
        }

        if (!/^(\*\.)?([\w-]+\.)+[a-z]{2,}$/i.test(domain)) {
            throw new Error(`域名格式无效：${domain}`);
        }

        if (domain.startsWith("*.") && domain.slice(2).includes("*")) {
            throw new Error(`通配符只能出现在最左侧：${domain}`);
        }

        if (seen.has(domain)) continue;

        seen.add(domain);
        domains.push(domain);
    }

    if (!domains.length) throw new Error("请至少填写一个域名。");

    return domains;
}

export function isValidEmail(email) {
    return /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(String(email || "").trim());
}
