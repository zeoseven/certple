"use client";

import { Check } from "@gravity-ui/icons";

const STEPS = [
    { id: 1, label: "配置证书" },
    { id: 2, label: "验证域名" },
    { id: 3, label: "完成" },
];

export function StepIndicator({ current }) {
    return (
        <ol className="mb-8 flex items-center gap-2 sm:gap-3" aria-label="申请步骤">
            {STEPS.map((step, index) => {
                const completed = current > step.id;
                const active = current === step.id;

                return (
                    <li key={step.id} className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                        <span
                            aria-current={active ? "step" : undefined}
                            className={`grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors ${
                                completed
                                    ? "border-accent bg-accent text-accent-foreground"
                                    : active
                                      ? "border-accent bg-accent/10 text-accent"
                                      : "border-border text-muted"
                            }`}
                        >
                            {completed ? <Check className="size-3.5" /> : step.id}
                        </span>
                        <span
                            className={`truncate text-xs font-medium sm:text-sm ${
                                active ? "text-foreground" : "text-muted"
                            }`}
                        >
                            {step.label}
                        </span>
                        {index < STEPS.length - 1 ? (
                            <span
                                aria-hidden="true"
                                className={`h-px min-w-4 flex-1 ${completed ? "bg-accent/50" : "bg-border"}`}
                            />
                        ) : null}
                    </li>
                );
            })}
        </ol>
    );
}
