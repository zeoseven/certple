import { createCsr } from "../crypto/csr";
import {
    bytesToBase64,
    bytesToBase64Url,
    jsonToBase64Url,
    pemToDer,
    sha256,
    utf8ToBytes,
} from "../crypto/encoding";
import { publicKeyJwk } from "../crypto/keys";

const DIRECTORY_CACHE_TTL = 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT = 30_000;

export class AcmeError extends Error {
    constructor(message, { status, type, detail, code } = {}) {
        super(message);
        this.name = "AcmeError";
        this.status = status;
        this.type = type;
        this.detail = detail;
        this.code = code;
    }
}

function directoryCacheKey(url) {
    return `ACME_HTML_cache_${url}`;
}

function problemMessage(data, fallback) {
    if (!data) return fallback;

    const detail = typeof data.detail === "string" ? data.detail : "";
    const type = typeof data.type === "string" ? data.type.split(":").pop() : "";

    return detail || type || fallback;
}

async function fetchWithTimeout(url, options = {}) {
    if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
        return fetch(url, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT) });
    }

    return fetch(url, options);
}

export class AcmeClient {
    constructor(directoryUrl) {
        this.directoryUrl = String(directoryUrl || "").replace(/\/+$/, "");
        this.directory = null;
        this.nonce = "";
        this.accountKey = null;
        this.accountUrl = "";
    }

    async loadDirectory({ force = false } = {}) {
        const key = directoryCacheKey(this.directoryUrl);

        if (!force) {
            try {
                const cached = JSON.parse(localStorage.getItem(key) || "null");

                if (cached?.data?.newOrder && Date.now() - cached.time < DIRECTORY_CACHE_TTL) {
                    this.directory = cached.data;

                    return this.directory;
                }
            } catch {
                /* 忽略损坏缓存 */
            }
        }

        let response;

        try {
            response = await fetchWithTimeout(this.directoryUrl, {
                headers: { Accept: "application/json" },
                cache: "no-store",
                mode: "cors",
            });
        } catch {
            throw new AcmeError("无法访问该 ACME 服务目录，请检查地址或该服务的跨域配置。", {
                code: "cors",
            });
        }

        const text = await response.text();

        let data = null;

        try {
            data = JSON.parse(text);
        } catch {
            /* 非 JSON */
        }

        if (!response.ok) {
            throw new AcmeError(problemMessage(data, `目录请求失败（${response.status}）。`), {
                status: response.status,
                type: data?.type,
                detail: data?.detail,
            });
        }

        if (!data?.newOrder) {
            throw new AcmeError("该 URL 不是有效的 ACME Directory（缺少 newOrder）。");
        }

        try {
            localStorage.setItem(key, JSON.stringify({ data, time: Date.now() }));
        } catch {
            /* 存储不可用时忽略缓存 */
        }

        this.directory = data;

        return data;
    }

    async getNonce(force = false) {
        if (!force && this.nonce) {
            const nonce = this.nonce;

            this.nonce = "";

            return nonce;
        }

        if (!this.directory?.newNonce) {
            throw new AcmeError("ACME 服务目录缺少 newNonce。");
        }

        let response;

        try {
            response = await fetchWithTimeout(this.directory.newNonce, {
                method: "HEAD",
                cache: "no-store",
            });
        } catch {
            throw new AcmeError(
                "无法获取 Replay-Nonce，该 ACME 服务可能不支持浏览器跨域访问。",
                { code: "cors" },
            );
        }

        const nonce = response.headers.get("replay-nonce");

        if (!nonce) {
            throw new AcmeError(
                "无法读取 Replay-Nonce 响应头，该 ACME 服务没有暴露必要的 CORS 响应头。",
                { code: "cors" },
            );
        }

        return nonce;
    }

    async #sign(data) {
        const algorithm =
            this.accountKey.type === "RSA"
                ? { name: "RSASSA-PKCS1-v1_5" }
                : { name: "ECDSA", hash: "SHA-256" };

        return new Uint8Array(await crypto.subtle.sign(algorithm, this.accountKey.key, utf8ToBytes(data)));
    }

    async #signedRequest(
        url,
        payload,
        { useJwk = false, responseType = "json", retry = true, accept = "application/json" } = {},
    ) {
        for (let attempt = 0; ; attempt++) {
            const nonce = await this.getNonce(attempt > 0);

            const protectedHeader = {
                alg: this.accountKey.type === "RSA" ? "RS256" : "ES256",
                nonce,
                url,
            };

            if (useJwk) {
                protectedHeader.jwk = publicKeyJwk(this.accountKey);
            } else {
                protectedHeader.kid = this.accountUrl;
            }

            const protected64 = jsonToBase64Url(protectedHeader);
            const payload64 = payload === null || payload === "" ? "" : jsonToBase64Url(payload);
            const signature = await this.#sign(`${protected64}.${payload64}`);

            let response;

            try {
                response = await fetchWithTimeout(url, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/jose+json",
                        Accept: accept,
                    },
                    body: JSON.stringify({
                        protected: protected64,
                        payload: payload64,
                        signature: bytesToBase64Url(signature),
                    }),
                    cache: "no-store",
                    mode: "cors",
                });
            } catch {
                throw new AcmeError("ACME 请求失败，请检查网络或该服务的跨域配置。", {
                    code: "cors",
                });
            }

            const replayNonce = response.headers.get("replay-nonce");

            if (replayNonce) this.nonce = replayNonce;

            if (!response.ok) {
                const text = await response.text();

                let data = null;

                try {
                    data = JSON.parse(text);
                } catch {
                    /* 非 JSON */
                }

                const message = problemMessage(data, `ACME 请求失败（${response.status}）。`);
                const isBadNonce = typeof data?.type === "string" && data.type.includes("badNonce");

                if (retry && attempt === 0 && isBadNonce) continue;

                throw new AcmeError(message, {
                    status: response.status,
                    type: data?.type,
                    detail: data?.detail,
                });
            }

            if (responseType === "none") {
                return { response, data: null, text: "" };
            }

            if (responseType === "text") {
                return { response, data: null, text: await response.text() };
            }

            const text = await response.text();

            if (!text) return { response, data: null, text: "" };

            try {
                return { response, data: JSON.parse(text), text };
            } catch {
                return { response, data: null, text };
            }
        }
    }

    async createAccount({ email, accountKey }) {
        this.accountKey = accountKey;

        // 前端以“点击继续”表示同意条款，注册账户时始终声明已同意。
        const payload = {
            contact: [`mailto:${email}`],
            termsOfServiceAgreed: true,
        };

        const { response, data } = await this.#signedRequest(this.directory.newAccount, payload, {
            useJwk: true,
        });

        const location = response.headers.get("location");

        if (!location) {
            throw new AcmeError(
                "无法读取账户 URL（Location 响应头），该 ACME 服务没有暴露必要的 CORS 响应头。",
                { code: "cors" },
            );
        }

        this.accountUrl = location;

        return { url: location, data };
    }

    async createOrder(domains) {
        const payload = {
            identifiers: domains.map((domain) => ({ type: "dns", value: domain })),
        };

        const { response, data } = await this.#signedRequest(this.directory.newOrder, payload);
        const orderUrl = response.headers.get("location");

        if (!orderUrl) {
            throw new AcmeError(
                "无法读取订单 URL（Location 响应头），该 ACME 服务没有暴露必要的 CORS 响应头。",
                { code: "cors" },
            );
        }

        return { order: data, orderUrl };
    }

    async getAuthorization(authorizationUrl) {
        const { data } = await this.#signedRequest(authorizationUrl, "");

        return data;
    }

    async loadAuthorizations({ order, domains, onProgress }) {
        const identifiers = order?.identifiers || [];
        const authorizationUrls = order?.authorizations || [];
        const orderNames = identifiers.map((identifier) => identifier.value).sort().join("|");
        const requestedNames = [...domains].sort().join("|");

        if (
            identifiers.length !== authorizationUrls.length ||
            identifiers.length !== domains.length ||
            orderNames !== requestedNames
        ) {
            throw new AcmeError("订单中的域名与配置不一致。");
        }

        const thumbprint = bytesToBase64Url(
            await sha256(utf8ToBytes(JSON.stringify(publicKeyJwk(this.accountKey)))),
        );

        const authorizations = [];

        for (let index = 0; index < authorizationUrls.length; index++) {
            onProgress?.(`读取验证信息 ${index + 1}/${authorizationUrls.length}`);

            const url = authorizationUrls[index];
            const data = await this.getAuthorization(url);

            // RFC 8555 §7.1.4：通配符授权的 identifier.value 不含 "*."，仅以 wildcard: true 标记。
            // 补回 "*." 才能与根域名授权区分，否则两条授权的 domain 会相同（React key 冲突）。
            const identifierValue = String(
                data?.identifier?.value || identifiers[index]?.value || "",
            ).toLowerCase();
            const domain =
                data?.wildcard && identifierValue && !identifierValue.startsWith("*.")
                    ? `*.${identifierValue}`
                    : identifierValue;

            for (const challenge of data.challenges || []) {
                challenge.authTxt = `${challenge.token}.${thumbprint}`;

                const digest = await sha256(utf8ToBytes(challenge.authTxt));

                challenge.authTxtSHA256 = bytesToBase64Url(digest);
                challenge.authTxtSHA256Base64 = bytesToBase64(digest);
            }

            data.domain = domain;
            data.authUrl = url;
            data.challenges = (data.challenges || []).sort((a, b) => {
                const rank = (challenge) => (challenge.type === "dns-01" ? 0 : challenge.type === "http-01" ? 1 : 2);

                return rank(a) - rank(b);
            });

            authorizations.push(data);
        }

        return authorizations;
    }

    async acceptChallenge(challenge) {
        await this.#signedRequest(challenge.url, {}, { responseType: "none" });
    }

    async getAuthorizationStatus(authorizationUrl) {
        const { data } = await this.#signedRequest(authorizationUrl, "");

        return data;
    }

    async finalizeOrder({ order, orderUrl, certificateKey, domains, onProgress, signal }) {
        let csrPem = order.csrPem;

        if (!csrPem) {
            const commonName = domains[0];

            csrPem = await createCsr(certificateKey, commonName, domains);
            order.csrPem = csrPem;
        }

        if (!order.finalizeSent) {
            const csr = bytesToBase64Url(pemToDer(csrPem));

            onProgress?.("提交证书签名请求（CSR）");

            await this.#signedRequest(order.finalize, { csr });
            order.finalizeSent = true;
        }

        const deadline = Date.now() + 90_000;

        let current = null;

        while (Date.now() < deadline) {
            if (signal?.aborted) throw new AcmeError("操作已取消。");

            const { data } = await this.#signedRequest(orderUrl, "");

            current = data;

            if (data?.status === "valid") {
                if (!data.certificate) throw new AcmeError("订单已完成，但没有返回证书地址。");

                const certificate = await this.#signedRequest(data.certificate, "", {
                    responseType: "text",
                    accept: "application/pem-certificate-chain",
                });

                return { csr: csrPem, certificatePem: certificate.text, order: data };
            }

            if (data?.status === "invalid") {
                throw new AcmeError(
                    data?.error?.detail || "订单状态为 invalid，证书签发失败。",
                    { type: data?.error?.type, detail: data?.error?.detail },
                );
            }

            onProgress?.(`等待签发（${data?.status || "processing"}）`);

            await new Promise((resolve) => setTimeout(resolve, 1500));
        }

        throw new AcmeError(
            `等待证书签发超时（当前状态：${current?.status || "processing"}），请稍后重试。`,
        );
    }
}

export function isAcmeError(error) {
    return error instanceof AcmeError;
}
