import "./globals.css";
import { ToastProvider, LayoutClientScript } from "./layout-client";



const THEME_SCRIPT = `
(function () {
    try {
        var stored = localStorage.getItem("certple-theme");
        var dark = stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
        document.documentElement.classList.toggle("dark", dark);
        document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    } catch (e) {}
})();
`;

export const metadata = {
    applicationName: "Certple",
    keywords: [
        "Certple",
        "免费SSL证书",
        "SSL",
        "TLS",
        "证书",
        "免费证书",
        "通配符证书",
        "Let's Encrypt",
        "ACME",
    ],
    icons: {
        icon: "/favicon.ico"
    }
};

export const viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#f7f7f7" },
        { media: "(prefers-color-scheme: dark)", color: "#111111" }
    ]
};

export default function ({ children }) {
    return (
        <html lang="zh-CN" suppressHydrationWarning>

            <body className="min-h-dvh bg-background text-foreground antialiased">

                <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />

                {children}

                <ToastProvider />

                <LayoutClientScript />

            </body>

        </html>
    );
};
