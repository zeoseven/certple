"use client";

import {
    ArrowDownToLine,
    ArrowRotateLeft,
    TrashBin,
} from "@gravity-ui/icons";
import {
    AlertDialog,
    Button,
    Card,
    Table,
    toast,
} from "@heroui/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import * as storage from "@/lib/storage";

function normalizeDomains(value) {
    if (Array.isArray(value)) return value.map(String).filter(Boolean);

    return String(value || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
}

function expiryStatus(expiresAt, now) {
    const remaining = storage.remainingTime(expiresAt);

    if (!remaining) return { className: "text-muted", text: "未知" };
    if (remaining.expired) return { className: "text-danger", text: "已过期" };

    const soon = expiresAt - now < 14 * 24 * 60 * 60 * 1000;

    return { className: soon ? "text-warning" : "text-success", text: remaining.text };
}

export function ManageView() {
    const router = useRouter();
    const [certificates, setCertificates] = useState([]);
    const [now, setNow] = useState(null);

    useEffect(() => {
        setCertificates(storage.getCertificates());
        setNow(Date.now());

        const timer = setInterval(() => setNow(Date.now()), 60_000);

        return () => clearInterval(timer);
    }, []);

    const currentTime = now || Date.now();

    const validCount = certificates.filter((certificate) => {
        const expiresAt = storage.certificateExpiry(certificate);

        return expiresAt && expiresAt > currentTime;
    }).length;
    const expiringCount = certificates.filter((certificate) => {
        const expiresAt = storage.certificateExpiry(certificate);

        return expiresAt && expiresAt > currentTime && expiresAt - currentTime < 14 * 24 * 60 * 60 * 1000;
    }).length;

    const remove = (index) => {
        const next = storage.removeCertificate(index);

        setCertificates([...next]);
        toast.success("证书已删除");
    };

    const download = (certificate, kind) => {
        const domains = normalizeDomains(certificate.domains);
        const name = storage.safeFileName(domains);
        const content = kind === "cert" ? certificate.cert : certificate.key;

        if (!content) {
            toast.danger("这份记录缺少对应的内容");

            return;
        }

        storage.downloadFile(`Certple_${name}.${kind === "cert" ? "pem" : "key"}`, content);
    };

    return (
        <>
            <PageHeader title="证书管理" />

            <div className="mb-6 grid gap-3 grid-cols-3">
                {[
                    { label: "已保存", value: certificates.length },
                    { label: "有效", value: validCount },
                    { label: "14 天内到期", value: expiringCount },
                ].map((stat) => (
                    <Card key={stat.label}>
                        <Card.Content>
                            <p className="text-xs text-muted">{stat.label}</p>
                            <p className="mt-1 text-2xl font-semibold tracking-tight font-mono">{stat.value}</p>
                        </Card.Content>
                    </Card>
                ))}
            </div>

            {certificates.length === 0 ? (
                <Card>
                    <Card.Content className="flex flex-col items-center gap-4 py-16 text-center">
                        <p className="text-base font-medium">还没有保存任何证书</p>
                        <div className="flex flex-wrap justify-center gap-2">
                            <Button onPress={() => router.push("/")}>申请第一张证书</Button>
                            <Button variant="tertiary" onPress={() => router.push("/settings")}>
                                导入数据
                            </Button>
                        </div>
                    </Card.Content>
                </Card>
            ) : (
                <Table>
                    <Table.ScrollContainer>
                        <Table.Content aria-label="已保存的证书" className="min-w-[760px]">
                            <Table.Header>
                                <Table.Column isRowHeader>域名</Table.Column>
                                <Table.Column>签发时间</Table.Column>
                                <Table.Column>剩余有效期</Table.Column>
                                <Table.Column>操作</Table.Column>
                            </Table.Header>
                            <Table.Body>
                                {certificates.map((certificate, index) => {
                                    const domains = normalizeDomains(certificate.domains);
                                    const expiresAt = storage.certificateExpiry(certificate);
                                    const expiry = expiryStatus(expiresAt, currentTime);

                                    return (
                                        <Table.Row key={`${certificate.time}-${index}`} id={`${certificate.time}-${index}`}>
                                            <Table.Cell>
                                                <span className="flex max-w-[260px] flex-wrap gap-x-2 gap-y-1 font-mono text-xs">
                                                    {domains.length ? domains.join(", ") : "未知域名"}
                                                </span>
                                            </Table.Cell>
                                            <Table.Cell>
                                                <span className="whitespace-nowrap text-xs text-muted">
                                                    {certificate.time
                                                        ? new Date(certificate.time).toLocaleString("zh-CN")
                                                        : "未知"}
                                                </span>
                                            </Table.Cell>
                                            <Table.Cell>
                                                <span className={`whitespace-nowrap text-xs ${expiry.className}`}>
                                                    {expiry.text}
                                                </span>
                                            </Table.Cell>
                                            <Table.Cell>
                                                <div className="flex flex-wrap items-center gap-1">
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onPress={() => download(certificate, "cert")}
                                                    >
                                                        <ArrowDownToLine className="size-3.5" />
                                                        PEM
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onPress={() => download(certificate, "key")}
                                                    >
                                                        <ArrowDownToLine className="size-3.5" />
                                                        KEY
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="tertiary"
                                                        onPress={() =>
                                                            router.push(
                                                                `/?domain=${encodeURIComponent(domains.join(","))}&type=0`,
                                                            )
                                                        }
                                                    >
                                                        <ArrowRotateLeft className="size-3.5" />
                                                        续期
                                                    </Button>

                                                    <AlertDialog>
                                                        <Button size="sm" variant="danger-soft">
                                                            <TrashBin className="size-3.5" />
                                                            删除
                                                        </Button>
                                                        <AlertDialog.Backdrop>
                                                            <AlertDialog.Container>
                                                                <AlertDialog.Dialog className="sm:max-w-[420px]">
                                                                    <AlertDialog.Header>
                                                                        <AlertDialog.Icon status="danger" />
                                                                        <AlertDialog.Heading>
                                                                            删除这份证书？
                                                                        </AlertDialog.Heading>
                                                                    </AlertDialog.Header>
                                                                    <AlertDialog.Body>
                                                                        <p>
                                                                            {domains.join(", ") || "未知域名"} 的证书与私钥
                                                                            将从本地存储中移除，此操作不可恢复。
                                                                        </p>
                                                                    </AlertDialog.Body>
                                                                    <AlertDialog.Footer>
                                                                        <Button slot="close" variant="tertiary">
                                                                            取消
                                                                        </Button>
                                                                        <Button
                                                                            slot="close"
                                                                            variant="danger"
                                                                            onPress={() => remove(index)}
                                                                        >
                                                                            删除
                                                                        </Button>
                                                                    </AlertDialog.Footer>
                                                                </AlertDialog.Dialog>
                                                            </AlertDialog.Container>
                                                        </AlertDialog.Backdrop>
                                                    </AlertDialog>
                                                </div>
                                            </Table.Cell>
                                        </Table.Row>
                                    );
                                })}
                            </Table.Body>
                        </Table.Content>
                    </Table.ScrollContainer>
                </Table>
            )}
        </>
    );
}
