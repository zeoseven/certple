"use client";

import { PageHeader } from "@/components/page-header";
import { StepConfig } from "@/components/wizard/step-config";
import { StepDone } from "@/components/wizard/step-done";
import { StepIndicator } from "@/components/wizard/step-indicator";
import { StepVerify } from "@/components/wizard/step-verify";
import { useCertificateWizard } from "@/components/wizard/use-wizard";

const PAGE_TITLES = {
    1: "申请证书",
    2: "验证域名所有权",
    3: "证书已就绪",
};

export function WizardPage() {
    const wizard = useCertificateWizard();

    return (
        <>
            <PageHeader title={PAGE_TITLES[wizard.step]} />

            <StepIndicator current={wizard.step} />

            {wizard.step === 1 ? <StepConfig wizard={wizard} /> : null}
            {wizard.step === 2 ? <StepVerify wizard={wizard} /> : null}
            {wizard.step === 3 ? <StepDone wizard={wizard} /> : null}
        </>
    );
}
