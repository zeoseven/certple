"use client";

import { ChevronDown, Key, Thunderbolt } from "@gravity-ui/icons";
import {
    Accordion,
    Alert,
    Button,
    Card,
    Input,
    Label,
    Link,
    Radio,
    RadioGroup,
    Spinner,
    TextArea,
    TextField,
} from "@heroui/react";

export function StepConfig({ wizard }) {
    const {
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
        configure,
    } = wizard;

    return (
        <div className="space-y-6">
            <Card>
                <Card.Header>
                    <Card.Title>证书信息</Card.Title>
                </Card.Header>
                <Card.Content className="space-y-6">
                    <TextField isRequired className="w-full" name="domains" value={domains} onChange={setDomains}>
                        <Label>域名</Label>
                        <Input
                            fullWidth
                            placeholder="example.org, *.example.org"
                            value={domains}
                            onChange={(event) => setDomains(event.target.value)}
                        />
                    </TextField>

                    <TextField isRequired className="w-full" name="email" type="email" value={email} onChange={setEmail}>
                        <Label>电子邮箱地址</Label>
                        <Input
                            fullWidth
                            placeholder="name@example.org"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                        />
                    </TextField>

                    <div className="space-y-3">
                        <Label>证书私钥</Label>
                        <RadioGroup
                            aria-label="证书私钥类型"
                            name="keyType"
                            orientation="horizontal"
                            value={keyType}
                            onChange={setKeyType}
                        >
                            <Radio value="ECC">
                                <Radio.Content className="rounded-xl border border-border/70 px-3 py-2">
                                    <Radio.Control>
                                        <Radio.Indicator />
                                    </Radio.Control>
                                    ECC P-256
                                </Radio.Content>
                            </Radio>
                            <Radio value="RSA">
                                <Radio.Content className="rounded-xl border border-border/70 px-3 py-2">
                                    <Radio.Control>
                                        <Radio.Indicator />
                                    </Radio.Control>
                                    RSA 2048
                                </Radio.Content>
                            </Radio>
                            <Radio value="custom">
                                <Radio.Content className="rounded-xl border border-border/70 px-3 py-2">
                                    <Radio.Control>
                                        <Radio.Indicator />
                                    </Radio.Control>
                                    使用已有私钥
                                </Radio.Content>
                            </Radio>
                        </RadioGroup>

                        {keyType === "custom" ? (
                            <TextField className="w-full" name="customKey" value={customKey} onChange={setCustomKey}>
                                <TextArea
                                    className="font-mono text-xs"
                                    placeholder="-----BEGIN PRIVATE KEY-----"
                                    rows={5}
                                    value={customKey}
                                    onChange={(event) => setCustomKey(event.target.value)}
                                />
                            </TextField>
                        ) : null}
                    </div>

                    <Accordion className="rounded-2xl border">
                        <Accordion.Item id="account-key">
                            <Accordion.Heading>
                                <Accordion.Trigger>
                                    <span className="flex items-center">
                                        ACME 账户私钥
                                    </span>
                                    <Accordion.Indicator>
                                        <ChevronDown className="size-4" />
                                    </Accordion.Indicator>
                                </Accordion.Trigger>
                            </Accordion.Heading>
                            <Accordion.Panel>
                                <Accordion.Body className="space-y-4">
                                    <RadioGroup
                                        aria-label="账户私钥管理方式"
                                        name="accountKeyMode"
                                        orientation="horizontal"
                                        value={accountKeyMode}
                                        onChange={setAccountKeyMode}
                                    >
                                        <Radio value="auto">
                                            <Radio.Content>
                                                <Radio.Control>
                                                    <Radio.Indicator />
                                                </Radio.Control>
                                                自动管理
                                            </Radio.Content>
                                        </Radio>
                                        <Radio value="manual">
                                            <Radio.Content>
                                                <Radio.Control>
                                                    <Radio.Indicator />
                                                </Radio.Control>
                                                手动输入 (一次性)
                                            </Radio.Content>
                                        </Radio>
                                    </RadioGroup>

                                    {savedAccountKey && accountKeyMode == "auto" ? (
                                        <span className="text-xs text-success">已使用本地保存的账户私钥，</span>
                                    ) : null}
                                    {accountKeyMode == "auto" && (
                                        <span className="text-xs">可前往设置页面更改 ACME 账户私钥。</span>
                                    )}

                                    {accountKeyMode === "manual" ? (
                                        <TextField
                                            className="w-full"
                                            name="accountKey"
                                            value={accountKeyInput}
                                            onChange={setAccountKeyInput}
                                        >
                                            <TextArea
                                                className="font-mono text-xs"
                                                placeholder="-----BEGIN PRIVATE KEY-----"
                                                rows={5}
                                                value={accountKeyInput}
                                                onChange={(event) => setAccountKeyInput(event.target.value)}
                                            />
                                        </TextField>
                                    ) : null}
                                </Accordion.Body>
                            </Accordion.Panel>
                        </Accordion.Item>
                    </Accordion>
                </Card.Content>
            </Card>

            {error ? (
                <Alert status="danger">
                    <Alert.Indicator />
                    <Alert.Content>
                        <Alert.Title>无法继续</Alert.Title>
                        <Alert.Description>{error}</Alert.Description>
                    </Alert.Content>
                </Alert>
            ) : null}

            <div>
                <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                    <Button isPending={busy} size="lg" onPress={configure}>
                        {busy ? <Spinner color="current" size="sm" /> : <Thunderbolt className="size-4" />}
                        {busy ? "正在创建订单" : <>继续 <em>Go!</em></>}
                    </Button>
                </div>
                <div className="text-xs text-muted">
                    点击继续后代表你同意 <Link href={meta?.termsOfService} rel="noreferrer" target="_blank">Let's Encrypt 使用条款<Link.Icon /></Link>，来自 Let's Encrypt 的 3 个月 TLS 证书。
                </div>
            </div>

            {busy && status ? (
                <p className="text-center text-xs text-muted" role="status">
                    {status}
                </p>
            ) : null}
        </div>
    );
}
