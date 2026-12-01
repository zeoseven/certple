"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { AcmeClient } from "@/lib/acme/client";
import { ACME_DIRECTORY_URL, isValidEmail, normalizeDomains } from "@/lib/acme/providers";
import { generateKey, parseKey } from "@/lib/crypto/keys";
import * as storage from "@/lib/storage";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function readPrefill() {
    if (typeof window === "undefined") return { domains: "", email: "", type: "1" };

    const search = new URLSearchParams(window.location.search);
    const queryDomain = search.get("domain");
    const queryType = search.get("type") || "1";

    if (queryDomain) {
        const clean = queryDomain.replace(/^(https?:\/\/)?/, "").replace(/\/.*$/, "");

        if (queryType === "1") {
            const base = clean
                .split(",")[0]
                .replace(/^www\./, "")
                .replace(/^\*\./, "");

            return {
                domains: `*.${base}, ${base}`,
                email: storage.getLastInput().email,
                type: queryType,
            };
        }

        return {
            domains: clean.split(",").map((item) => item.trim()).join(", "),
            email: storage.getLastInput().email,
            type: queryType,
        };
    }

    return {
        domains: storage.getLastInput().domain,
        email: storage.getLastInput().email,
        type: queryType,
    };
}

export function useCertificateWizard() {
    const [domains, setDomains] = useState("");
    const [email, setEmail] = useState("");
    const [keyType, setKeyType] = useState("ECC");
    const [customKey, setCustomKey] = useState("");
    const [accountKeyMode, setAccountKeyMode] = useState("auto");
    const [accountKeyInput, setAccountKeyInput] = useState("");
    const [savedAccountKey, setSavedAccountKey] = useState("");
    const [meta, setMeta] = useState(null);

    const [step, setStep] = useState(1);
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState("");
    const [error, setError] = useState("");
    const [authorizations, setAuthorizations] = useState([]);
    const [verifying, setVerifying] = useState(false);
    const [result, setResult] = useState(null);

    const clientRef = useRef(null);
    const orderRef = useRef(null);
    const certificateKeyRef = useRef(null);
    const domainsRef = useRef([]);
    const runRef = useRef(0);
    const abortRef = useRef(null);
    const initializedRef = useRef(false);

    const directoryUrl = ACME_DIRECTORY_URL;

    useEffect(() => {
        if (initializedRef.current) return;

        initializedRef.current = true;

        const prefill = readPrefill();

        setDomains(prefill.domains);
        setEmail(prefill.email);
        setSavedAccountKey(storage.getAccountKeyPem());
    }, []);

    useEffect(() => {
        let alive = true;

        const timer = setTimeout(async () => {
            try {
                const client = new AcmeClient(directoryUrl);
                const directory = await client.loadDirectory();

                if (!alive) return;

                setMeta(directory.meta || {});
            } catch {
                if (!alive) return;

                setMeta(null);
            }
        }, 300);

        return () => {
            alive = false;
            clearTimeout(timer);
        };
    }, [directoryUrl]);

    useEffect(() => {
        return () => {
            runRef.current += 1;
            abortRef.current?.abort();
        };
    }, []);

    // 授权以授权 URL 标识（唯一），而非域名：通配符与根域名可能对应同一条 identifier。
    const updateAuthorization = useCallback((authUrl, patch) => {
        setAuthorizations((current) =>
            current.map((authorization) =>
                (authorization.authUrl || authorization.domain) === authUrl
                    ? { ...authorization, ...patch }
                    : authorization,
            ),
        );
    }, []);

    const selectChallenge = useCallback(
        (authUrl, type) => {
            setAuthorizations((current) =>
                current.map((authorization) =>
                    (authorization.authUrl || authorization.domain) === authUrl
                        ? { ...authorization, selectedType: type }
                        : authorization,
                ),
            );
        },
        [],
    );

    const reset = useCallback(() => {
        runRef.current += 1;
        abortRef.current?.abort();
        abortRef.current = null;
        setStep(1);
        setAuthorizations([]);
        setResult(null);
        setError("");
        setStatus("");
        setVerifying(false);
        setBusy(false);
    }, []);

    const configure = useCallback(async () => {
        if (busy) return;

        setError("");

        let parsedDomains;
        let accountKey;
        let certificateKey;

        try {
            parsedDomains = normalizeDomains(domains);

            if (!isValidEmail(email)) throw new Error("请填写有效的电子邮箱地址。");

            if (accountKeyMode === "manual" && !accountKeyInput.trim()) {
                throw new Error("请输入 ACME 账户私钥，或切换为自动管理。");
            }

            if (keyType === "custom" && !customKey.trim()) {
                throw new Error("请输入证书私钥，或选择自动生成。");
            }
        } catch (validationError) {
            setError(validationError.message);

            return;
        }

        const run = ++runRef.current;

        abortRef.current = new AbortController();
        setBusy(true);
        setStatus("读取 ACME 服务目录…");

        try {
            const client = new AcmeClient(directoryUrl);
            const directory = await client.loadDirectory();

            if (run !== runRef.current) return;

            setMeta(directory.meta || {});

            setStatus("准备 ACME 账户私钥…");

            const accountPem =
                accountKeyMode === "manual" ? accountKeyInput.trim() : savedAccountKey;

            if (accountPem) {
                accountKey = await parseKey(accountPem, { mustBePrivate: true });
            } else {
                accountKey = await generateKey("ECC", "P-256");
                storage.saveAccountKeyPem(accountKey.pem);
                setSavedAccountKey(accountKey.pem);
            }

            if (run !== runRef.current) return;

            setStatus("准备证书私钥…");

            if (keyType === "custom") {
                certificateKey = await parseKey(customKey.trim(), { mustBePrivate: true });
            } else {
                certificateKey = await generateKey(keyType);
            }

            if (run !== runRef.current) return;

            setStatus("注册 ACME 账户…");
            await client.createAccount({
                email: email.trim(),
                accountKey,
            });

            if (run !== runRef.current) return;

            setStatus("创建证书订单…");
            const { order, orderUrl } = await client.createOrder(parsedDomains);

            if (run !== runRef.current) return;

            const loaded = await client.loadAuthorizations({
                order,
                domains: parsedDomains,
                onProgress: setStatus,
            });

            if (run !== runRef.current) return;

            const prepared = loaded.map((authorization) => {
                const dns = authorization.challenges.find((challenge) => challenge.type === "dns-01");
                const http = authorization.challenges.find((challenge) => challenge.type === "http-01");

                return {
                    ...authorization,
                    selectedType: dns ? "dns-01" : http ? "http-01" : authorization.challenges[0]?.type,
                    state: "idle",
                    attempts: 0,
                    error: "",
                };
            });

            clientRef.current = client;
            orderRef.current = { order, orderUrl };
            certificateKeyRef.current = certificateKey;
            domainsRef.current = parsedDomains;

            storage.saveLastInput({ domain: parsedDomains.join(", "), email: email.trim() });

            for (const domain of parsedDomains) storage.addDomainHistory(domain);

            setAuthorizations(prepared);
            setStep(2);
            setStatus("");
        } catch (configureError) {
            if (run === runRef.current) {
                setError(configureError.message || "创建订单失败。");
                setStatus("");
            }
        } finally {
            if (run === runRef.current) setBusy(false);
        }
    }, [
        accountKeyInput,
        accountKeyMode,
        busy,
        customKey,
        domains,
        email,
        keyType,
        savedAccountKey,
    ]);

    const verifyAll = useCallback(async () => {
        if (verifying || !clientRef.current || !orderRef.current) return;

        const run = ++runRef.current;

        setVerifying(true);
        setError("");

        const list = authorizations;

        try {
            for (const authorization of list) {
                if (run !== runRef.current) return;
                if (authorization.state === "valid") continue;

                const authorizationKey = authorization.authUrl || authorization.domain;
                const challenge =
                    authorization.challenges.find(
                        (item) => item.type === authorization.selectedType,
                    ) || authorization.challenges[0];

                if (!challenge) throw new Error(`${authorization.domain} 没有可用的验证方式。`);

                try {
                    updateAuthorization(authorizationKey, {
                        state: "pending",
                        attempts: 0,
                        error: "",
                    });

                    await clientRef.current.acceptChallenge(challenge);

                    let valid = false;

                    for (let attempt = 1; attempt <= 60; attempt++) {
                        if (run !== runRef.current) return;

                        updateAuthorization(authorizationKey, {
                            state: "pending",
                            attempts: attempt,
                        });

                        const data = await clientRef.current.getAuthorizationStatus(
                            authorization.authUrl,
                        );

                        if (data.status === "valid") {
                            valid = true;
                            break;
                        }

                        if (data.status === "invalid") {
                            const failed = (data.challenges || []).find((item) => item.error);
                            const detail =
                                failed?.error?.detail || "验证失败，请检查 DNS 记录或文件。";

                            throw new Error(`${authorization.domain} 验证失败：${detail}`);
                        }

                        await sleep(1500);
                    }

                    if (!valid) throw new Error(`${authorization.domain} 验证超时。`);

                    updateAuthorization(authorizationKey, { state: "valid", attempts: 0 });
                } catch (verifyItemError) {
                    updateAuthorization(authorizationKey, {
                        state: "error",
                        error: verifyItemError.message,
                    });
                    throw verifyItemError;
                }
            }

            setStatus("全部域名验证通过，正在签发证书…");

            const finalized = await clientRef.current.finalizeOrder({
                ...orderRef.current,
                certificateKey: certificateKeyRef.current,
                domains: domainsRef.current,
                onProgress: setStatus,
                signal: abortRef.current?.signal,
            });

            if (run !== runRef.current) return;

            const time = new Date().toISOString();

            storage.addCertificate({
                cert: finalized.certificatePem,
                key: certificateKeyRef.current.pem,
                time,
                domains: domainsRef.current,
            });

            setResult({
                ...finalized,
                certificateKeyPem: certificateKeyRef.current.pem,
                domains: domainsRef.current,
                time,
            });
            setStep(3);
            setStatus("");
        } catch (verifyError) {
            if (run === runRef.current) {
                setError(verifyError.message || "验证过程失败。");
                setStatus("");
            }
        } finally {
            if (run === runRef.current) setVerifying(false);
        }
    }, [authorizations, updateAuthorization, verifying]);

    const stopVerification = useCallback(() => {
        runRef.current += 1;
        abortRef.current?.abort();
        setVerifying(false);
        setStatus("");
        setAuthorizations((current) =>
            current.map((authorization) =>
                authorization.state === "pending"
                    ? { ...authorization, state: "idle", attempts: 0 }
                    : authorization,
            ),
        );
    }, []);

    const goBackToConfig = useCallback(() => {
        runRef.current += 1;
        abortRef.current?.abort();
        setVerifying(false);
        setStatus("");
        setStep(1);
        setError("");
    }, []);

    return {
        step,
        domains,
        setDomains,
        email,
        setEmail,
        keyType,
        setKeyType,
        customKey,
        setCustomKey,
        accountKeyMode,
        setAccountKeyMode,
        accountKeyInput,
        setAccountKeyInput,
        savedAccountKey,
        meta,
        busy,
        status,
        error,
        setError,
        authorizations,
        selectChallenge,
        verifying,
        result,
        configure,
        verifyAll,
        stopVerification,
        goBackToConfig,
        reset,
    };
}
