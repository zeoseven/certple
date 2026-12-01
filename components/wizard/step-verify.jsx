"use client";

import { Play } from "@gravity-ui/icons";
import { Alert, Button, Card, Label, ProgressBar, Spinner } from "@heroui/react";

import { ChallengeCard } from "@/components/wizard/challenge-card";

export function StepVerify({ wizard }) {
    const {
        authorizations,
        selectChallenge,
        verifying,
        error,
        status,
        verifyAll,
        stopVerification,
        goBackToConfig,
    } = wizard;

    const total = authorizations.length;
    const valid = authorizations.filter((authorization) => authorization.state === "valid").length;
    const percent = total ? Math.round((valid / total) * 100) : 0;

    return (
        <div className="space-y-6">
            <Card>
                <Card.Content className="space-y-3">
                    <div className="flex items-center justify-between gap-4">
                        <p className="text-sm font-medium">
                            验证进度
                            <span className="ml-2 font-normal text-muted">
                                {valid} / {total}
                            </span>
                        </p>
                        {verifying ? (
                            <span className="flex items-center gap-2 text-xs text-muted" role="status">
                                <Spinner color="accent" size="sm" />
                                {status || "正在验证…"}
                            </span>
                        ) : null}
                    </div>
                    <ProgressBar aria-label="验证进度" value={percent}>
                        <Label className="sr-only">验证进度</Label>
                        <ProgressBar.Track>
                            <ProgressBar.Fill />
                        </ProgressBar.Track>
                    </ProgressBar>
                </Card.Content>
            </Card>

            <div className="space-y-4">
                {authorizations.map((authorization) => (
                    <ChallengeCard
                        key={authorization.authUrl || authorization.domain}
                        authorization={authorization}
                        disabled={verifying || authorization.state === "valid"}
                        onSelect={selectChallenge}
                    />
                ))}
            </div>

            {error ? (
                <Alert status="danger">
                    <Alert.Indicator />
                    <Alert.Content>
                        <Alert.Title>验证或签发失败</Alert.Title>
                        <Alert.Description>{error}</Alert.Description>
                    </Alert.Content>
                </Alert>
            ) : null}

            <div className="flex flex-col gap-3 border-t border-border/60 pt-6 sm:flex-row sm:items-center sm:justify-end">
                <Button isDisabled={verifying} variant="tertiary" onPress={goBackToConfig}>
                    返回修改配置
                </Button>
                {verifying ? (
                    <Button variant="danger-soft" onPress={stopVerification}>
                        停止验证
                    </Button>
                ) : (
                    <Button size="lg" onPress={verifyAll}>
                        <Play className="size-4" />
                        开始验证并签发
                    </Button>
                )}
            </div>
        </div>
    );
}
