import { EnvironmentGuard } from "@/components/environment-guard";
import { SiteShell } from "@/components/site-shell";

export default function SiteLayout({ children }) {
    return (
        <SiteShell>
            <EnvironmentGuard />
            {children}
        </SiteShell>
    );
}
