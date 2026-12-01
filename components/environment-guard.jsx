"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export function EnvironmentGuard() {
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (pathname.startsWith("/more/error")) return;

        let code = "";

        if (window.isSecureContext === false) {
            code = "no-https";
        } else if (!globalThis.crypto?.subtle) {
            code = globalThis.crypto ? "no-crypto" : "browser-old-version";
        }

        if (code) {
            router.replace(`/more/error/?q=${encodeURIComponent(code)}`);
        }
    }, [pathname, router]);

    return null;
}
