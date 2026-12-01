"use client";

import { Check, Copy } from "@gravity-ui/icons";
import { Button, Input, toast } from "@heroui/react";
import { useState } from "react";

import { copyText } from "@/lib/clipboard";

export function CopyRow({ label, value, href, mono = true }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        if (await copyText(value)) {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
            toast.success("已复制");
        } else {
            toast.danger("复制失败，请手动复制");
        }
    };

    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted">{label}</span>
                <div className="flex items-center gap-2">
                    {href ? (
                        <a
                            className="text-[11px] text-accent underline-offset-2 hover:underline"
                            href={href}
                            rel="noreferrer"
                            target="_blank"
                        >
                            检查记录
                        </a>
                    ) : null}
                    <Button isIconOnly aria-label={`复制${label}`} size="sm" variant="ghost" onPress={handleCopy}>
                        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    </Button>
                </div>
            </div>
            <Input
                readOnly
                fullWidth
                aria-label={label}
                className={`w-full ${mono ? "font-mono text-xs" : "text-sm"}`}
                value={value}
            />
        </div>
    );
}
