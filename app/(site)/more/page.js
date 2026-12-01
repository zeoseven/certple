import { Card, Link, Typography } from "@heroui/react";

import { PageHeader } from "@/components/page-header";
import packageData from "@/package.json";

export const metadata = {
    title: "关于 Certple"
};

export default function MorePage() {
    return (
        <>
            <PageHeader title="关于 Certple" />

            <div className="space-y-6">
                <div className="mb-6 px-6 py-4 rounded-3xl" style={{ backgroundColor: "#00cc0010" }}>
                    <p className="mb-2 font-bold" style={{ color: "#00cc00" }}>Certple</p>
                    <Typography type="h3" className="font-serif">简单快速的申请免费 TLS/SSL 证书</Typography>
                </div>

                <Card>
                    <Card.Footer className="flex flex-wrap gap-5">
                        <Link href="https://github.com/zeoseven/certple" target="_blank" rel="noreferrer noopener">
                            GitHub
                            <Link.Icon />
                        </Link>
                        <Link href="https://zeoseven.com/sponsors/" target="_blank" rel="noreferrer noopener">
                            赞助 ZeoSeven
                            <Link.Icon />
                        </Link>
                    </Card.Footer>
                </Card>

                <p className="text-xs text-muted">© 2025–2026 ZeoSeven</p>
            </div>
        </>
    );
}
