"use client";

import {
    ArrowDownToLine,
    ArrowUpFromLine,
    TrashBin,
} from "@gravity-ui/icons";
import {
    AlertDialog,
    Button,
    Card,
    TextArea,
    toast,
} from "@heroui/react";
import { useEffect, useRef, useState } from "react";

import { PageHeader } from "@/components/page-header";
import * as storage from "@/lib/storage";

export function SettingsView() {
    const [accountKey, setAccountKey] = useState("");
    const [raw, setRaw] = useState("");
    const fileRef = useRef(null);

    const refresh = () => {
        setRaw(JSON.stringify(storage.exportData(), null, 2));
    };

    useEffect(() => {
        setAccountKey(storage.getAccountKeyPem());
        refresh();
    }, []);

    const exportData = () => {
        const data = storage.exportData();

        storage.downloadFile("Certple_Data.json", JSON.stringify(data, null, 2), "application/json");
        toast.success("数据已导出");
    };

    const importData = async (event) => {
        const file = event.target.files?.[0];

        event.target.value = "";

        if (!file) return;

        try {
            const text = await file.text();
            const data = JSON.parse(text);

            storage.importData(data);
            setAccountKey(storage.getAccountKeyPem());
            refresh();
            toast.success("数据导入成功");
        } catch (error) {
            toast.danger(`导入失败：${error.message}`);
        }
    };

    const clearData = () => {
        storage.clearAllData();
        setAccountKey("");
        refresh();
        toast.success("本地数据已清空");
        window.location.reload();
    };

    const saveAccountKey = () => {
        storage.saveAccountKeyPem(accountKey.trim());
        refresh();
        toast.success("账户私钥已保存");
    };

    return (
        <>
            <PageHeader title="设置" />

            <div className="space-y-6">
                <Card>
                    <Card.Header>
                        <Card.Title>数据管理</Card.Title>
                    </Card.Header>
                    <Card.Content>
                        <div className="flex flex-wrap gap-2">
                            <Button variant="secondary" onPress={exportData}>
                                <ArrowDownToLine className="size-4" />
                                导出数据
                            </Button>
                            <Button variant="tertiary" onPress={() => fileRef.current?.click()}>
                                <ArrowUpFromLine className="size-4" />
                                导入数据
                            </Button>
                            <AlertDialog>
                                <Button variant="danger-soft">
                                    <TrashBin className="size-4" />
                                    清空数据
                                </Button>
                                <AlertDialog.Backdrop>
                                    <AlertDialog.Container>
                                        <AlertDialog.Dialog className="sm:max-w-[420px]">
                                            <AlertDialog.Header>
                                                <AlertDialog.Icon status="danger" />
                                                <AlertDialog.Heading>清空所有本地数据？</AlertDialog.Heading>
                                            </AlertDialog.Header>
                                            <AlertDialog.Body>
                                                <p>这会删除证书、历史域名和 ACME 账户私钥，且无法恢复。</p>
                                            </AlertDialog.Body>
                                            <AlertDialog.Footer>
                                                <Button slot="close" variant="tertiary">
                                                    取消
                                                </Button>
                                                <Button slot="close" variant="danger" onPress={clearData}>
                                                    清空数据
                                                </Button>
                                            </AlertDialog.Footer>
                                        </AlertDialog.Dialog>
                                    </AlertDialog.Container>
                                </AlertDialog.Backdrop>
                            </AlertDialog>
                        </div>

                        <input
                            ref={fileRef}
                            accept=".json,application/json"
                            className="hidden"
                            type="file"
                            onChange={importData}
                        />
                    </Card.Content>
                </Card>

                <Card>
                    <Card.Header>
                        <Card.Title>ACME 账户私钥</Card.Title>
                    </Card.Header>
                    <Card.Content className="space-y-3">
                        <TextArea
                            aria-label="ACME 账户私钥"
                            className="font-mono text-xs"
                            placeholder="-----BEGIN PRIVATE KEY-----"
                            rows={6}
                            value={accountKey}
                            onChange={(event) => setAccountKey(event.target.value)}
                        />
                        <div className="flex justify-end">
                            <Button variant="secondary" onPress={saveAccountKey}>
                                保存账户私钥
                            </Button>
                        </div>
                    </Card.Content>
                </Card>

                <Card>
                    <Card.Header>
                        <Card.Title>本地原始数据</Card.Title>
                    </Card.Header>
                    <Card.Content>
                        <TextArea
                            readOnly
                            aria-label="导出的原始数据"
                            className="font-mono text-[11px] w-full"
                            rows={12}
                            value={raw}
                        />
                    </Card.Content>
                </Card>
            </div>
        </>
    );
}
