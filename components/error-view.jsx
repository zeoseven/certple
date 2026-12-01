"use client";

import { ArrowLeft } from "@gravity-ui/icons";
import { Alert, Button, Card, Link } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";

const MESSAGES = {
    "no-https": "正在使用非 HTTPS 的不安全协议访问，浏览器无法启用 Web Crypto。",
    "browser-old-version": "浏览器版本过低，无法支持当前所需的 Web Crypto API。",
    "no-crypto": "浏览器不支持 Web Cryptography API，请更新浏览器或使用新版 Chrome / Edge / Firefox。",
};

export function ErrorView() {
    const router = useRouter();
    const [detail, setDetail] = useState(null);

    useEffect(() => {
        const code = new URLSearchParams(window.location.search).get("q");

        setDetail({
            code,
            message: MESSAGES[code] || (code ? `未知错误：${code}` : "未提供错误信息。"),
        });
    }, []);

    return (
        <>
            <PageHeader title="出现错误" />

            <Card>
                <Card.Content className="space-y-5 py-8">
                    <Alert status="danger">
                        <Alert.Indicator />
                        <Alert.Content>
                            <Alert.Title>当前环境无法运行 Certple</Alert.Title>
                            <Alert.Description>
                                {detail ? detail.message : "正在读取错误信息…"}
                            </Alert.Description>
                        </Alert.Content>
                    </Alert>

                    <div className="flex flex-wrap gap-2">
                        <Button onPress={() => router.push("/")}>
                            <ArrowLeft className="size-4" />
                            返回申请页
                        </Button>
                        <Link href="https://github.com/zeoseven/certple/issues" target="_blank" rel="noreferrer noopener">
                            反馈问题
                        </Link>
                    </div>
                </Card.Content>
            </Card>
        </>
    );
}
