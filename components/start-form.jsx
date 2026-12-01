"use client";

import {
    Button,
    Input,
    Label,
    Radio,
    RadioGroup,
    TextField,
} from "@heroui/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function StartForm() {
    const router = useRouter();
    const [domain, setDomain] = useState("");
    const [type, setType] = useState("1");
    const [error, setError] = useState("");

    const submit = () => {
        const clean = domain
            .trim()
            .replace(/^(https?:\/\/)?/, "")
            .replace(/\/.*$/, "")
            .replace(/^www\./, "");

        if (!clean) {
            setError("请填写域名。");

            return;
        }

        if (!/^[^\s,;]+\.[^\s,;]+$/.test(clean)) {
            setError("域名格式看起来不正确，例如 example.org。");

            return;
        }

        setError("");
        router.push(`/?domain=${encodeURIComponent(clean)}&type=${type}`);
    };

    return (
        <form
            className="space-y-4"
            onSubmit={(event) => {
                event.preventDefault();
                submit();
            }}
        >
            <TextField isRequired className="w-full" name="domain">
                <Label>你的域名</Label>
                <Input
                    fullWidth
                    placeholder="example.org"
                    value={domain}
                    variant="secondary"
                    onChange={(event) => setDomain(event.target.value)}
                />
            </TextField>

            <RadioGroup
                aria-label="证书类型"
                name="type"
                orientation="horizontal"
                value={type}
                onChange={setType}
            >
                <Radio value="1">
                    <Radio.Content className="flex items-center gap-2 rounded-xl border border-border/70 px-3 py-2">
                        <Radio.Control>
                            <Radio.Indicator />
                        </Radio.Control>
                        通配符证书
                    </Radio.Content>
                </Radio>
                <Radio value="0">
                    <Radio.Content className="flex items-center gap-2 rounded-xl border border-border/70 px-3 py-2">
                        <Radio.Control>
                            <Radio.Indicator />
                        </Radio.Control>
                        单域名证书
                    </Radio.Content>
                </Radio>
            </RadioGroup>

            {error ? <p className="text-sm text-danger">{error}</p> : null}

            <Button fullWidth size="lg" type="submit">
                开始申请
            </Button>
        </form>
    );
}
