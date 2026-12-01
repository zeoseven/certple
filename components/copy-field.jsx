"use client";

import { ArrowDownToLine, Check, Copy } from "@gravity-ui/icons";
import { Button, Label, TextArea, toast } from "@heroui/react";
import { useState } from "react";

import { copyText } from "@/lib/clipboard";
import { downloadFile } from "@/lib/storage";

export function CopyField({ label, value, filename, rows = 5 }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        const ok = await copyText(value);

        if (ok) {
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
            toast.success("已复制到剪贴板");
        } else {
            toast.danger("复制失败，请手动选择文本复制");
        }
    };

    return (
        <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <Label>{label}</Label>
                </div>
                <div className="flex items-center gap-2">
                    <Button size="sm" variant="tertiary" onPress={handleCopy}>
                        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                        {copied ? "已复制" : "复制"}
                    </Button>
                    {filename ? (
                        <Button
                            size="sm"
                            variant="secondary"
                            onPress={() => downloadFile(filename, value)}
                        >
                            <ArrowDownToLine className="size-3.5" />
                            下载
                        </Button>
                    ) : null}
                </div>
            </div>
            <TextArea
                readOnly
                aria-label={label}
                className="font-mono text-xs"
                rows={rows}
                value={value}
            />
        </div>
    );
}
