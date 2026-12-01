"use client";

import { ArrowRight, CircleCheck, Plus } from "@gravity-ui/icons";
import { Button, Card } from "@heroui/react";
import { useRouter } from "next/navigation";

import { CopyField } from "@/components/copy-field";
import { safeFileName } from "@/lib/storage";

export function StepDone({ wizard }) {
    const router = useRouter();
    const { result, reset } = wizard;

    if (!result) return null;

    const baseName = safeFileName(result.domains);

    return (
        <div className="space-y-6">
            <Card className="border border-success/30 bg-success/5">
                <Card.Content className="flex flex-col items-center gap-4 py-12 text-center">
                    <span className="grid size-16 place-items-center rounded-full bg-success/15 text-success">
                        <CircleCheck className="size-8" />
                    </span>
                    <div className="space-y-1">
                        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">证书已签发</h2>
                        <p className="font-mono text-xs text-muted">{result.domains.join(", ")}</p>
                    </div>
                </Card.Content>
            </Card>

            <Card>
                <Card.Header>
                    <Card.Title>证书文件</Card.Title>
                </Card.Header>
                <Card.Content className="space-y-6">
                    <CopyField
                        filename={`Certple_${baseName}.pem`}
                        label="证书 PEM"
                        rows={7}
                        value={result.certificatePem}
                    />
                    <CopyField
                        filename={`Certple_${baseName}.key`}
                        label="私钥 KEY"
                        rows={7}
                        value={result.certificateKeyPem}
                    />
                </Card.Content>
            </Card>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button variant="tertiary" onPress={reset}>
                    <Plus className="size-4" />
                    再申请一张
                </Button>
                <Button onPress={() => router.push("/manage")}>
                    前往证书管理
                    <ArrowRight className="size-4" />
                </Button>
            </div>
        </div>
    );
}
