"use client";

import { TriangleExclamation } from "@gravity-ui/icons";
import {
    Card,
    Label,
    Radio,
    RadioGroup,
} from "@heroui/react";

import { CopyRow } from "@/components/copy-row";

const STATUS = {
    idle: { label: "待验证", className: "text-muted" },
    pending: { label: "验证中", className: "text-accent" },
    valid: { label: "已验证", className: "text-success" },
    error: { label: "失败", className: "text-danger" },
};

function challengeName(type) {
    if (type === "dns-01") return "DNS 记录验证";
    if (type === "http-01") return "文件验证";

    return type.toUpperCase();
}

export function ChallengeCard({ authorization, onSelect, disabled }) {
    const status = STATUS[authorization.state] || STATUS.idle;
    const identifier = authorization.identifier?.value || authorization.domain;
    const selected =
        authorization.challenges.find((challenge) => challenge.type === authorization.selectedType) ||
        authorization.challenges[0];
    const available = authorization.challenges.filter((challenge) =>
        ["dns-01", "http-01"].includes(challenge.type),
    );

    return (
        <Card
            className={
                authorization.state === "valid"
                    ? "border border-success/35"
                    : authorization.state === "error"
                      ? "border border-danger/35"
                      : undefined
            }
        >
            <Card.Header className="flex-row flex-wrap items-center justify-between gap-2">
                <Card.Title className="font-mono text-base">{authorization.domain}</Card.Title>
                <span className={`text-xs ${status.className}`}>
                    {status.label}
                    {authorization.state === "pending" && authorization.attempts
                        ? ` · ${authorization.attempts}`
                        : ""}
                </span>
            </Card.Header>

            <Card.Content className="space-y-4">
                {available.length > 1 ? (
                    <div className="space-y-2">
                        <Label className="text-xs text-muted">验证方式</Label>
                        <RadioGroup
                            aria-label={`${authorization.domain} 验证方式`}
                            isDisabled={disabled || authorization.state === "pending" || authorization.state === "valid"}
                            name={`challenge-${authorization.domain}`}
                            orientation="horizontal"
                            value={authorization.selectedType}
                            onChange={(value) =>
                                onSelect(authorization.authUrl || authorization.domain, value)
                            }
                        >
                            {available.map((challenge) => (
                                <Radio key={challenge.type} value={challenge.type}>
                                    <Radio.Content className="rounded-lg border border-border/70 px-3 py-1.5 text-xs">
                                        <Radio.Control>
                                            <Radio.Indicator />
                                        </Radio.Control>
                                        {challengeName(challenge.type)}
                                    </Radio.Content>
                                </Radio>
                            ))}
                        </RadioGroup>
                    </div>
                ) : null}

                {selected?.type === "dns-01" ? (
                    <div className="space-y-3 rounded-xl bg-surface-secondary/60 p-3">
                        <CopyRow
                            label="TXT 主机记录（名称）"
                            value={`_acme-challenge.${identifier}`}
                        />
                        <CopyRow
                            href={`https://dns.alidns.com/resolve?type=16&name=_acme-challenge.${encodeURIComponent(identifier)}`}
                            label="TXT 记录值（内容）"
                            value={selected.authTxtSHA256}
                        />
                    </div>
                ) : selected?.type === "http-01" ? (
                    <div className="space-y-3 rounded-xl bg-surface-secondary/60 p-3">
                        <CopyRow
                            label="验证文件路径"
                            value={`http://${identifier}/.well-known/acme-challenge/${selected.token}`}
                        />
                        <CopyRow label="文件内容" value={selected.authTxt} />
                    </div>
                ) : null}

                {authorization.error ? (
                    <p className="flex items-start gap-2 text-xs leading-5 text-danger">
                        <TriangleExclamation className="mt-0.5 size-3.5 shrink-0" />
                        {authorization.error}
                    </p>
                ) : null}
            </Card.Content>
        </Card>
    );
}
