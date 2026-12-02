"use client";

import { PageHeader } from "@/components/page-header";
import { StepConfig } from "@/components/wizard/step-config";
import { StepDone } from "@/components/wizard/step-done";
import { StepIndicator } from "@/components/wizard/step-indicator";
import { StepVerify } from "@/components/wizard/step-verify";
import { useCertificateWizard } from "@/components/wizard/use-wizard";
import { Link } from "@heroui/react";

const PAGE_TITLES = {
    1: "申请证书",
    2: "验证域名所有权",
    3: "证书已就绪",
};

export function WizardPage() {
    const wizard = useCertificateWizard();

    return (
        <>
            <PageHeader
                title={PAGE_TITLES[wizard.step]}
                info={<>
                    <span>需要帮助吗？ Certple 提供了 </span>
                    <Link className="underline" href="/docs/" target="_blank">文档<Link.Icon /></Link>
                    <span> 和 </span>
                    <Link className="underline" href="https://www.bilibili.com/video/BV1KRBuYrEjo/" rel="noopener" target="_blank">视频<Link.Icon /></Link>
                    <span>。</span>
                </>}
            />


            <StepIndicator current={wizard.step} />

            {wizard.step === 1 ? <StepConfig wizard={wizard} /> : null}
            {wizard.step === 2 ? <StepVerify wizard={wizard} /> : null}
            {wizard.step === 3 ? <StepDone wizard={wizard} /> : null}
        </>
    );
}
