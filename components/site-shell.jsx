"use client";

import {
    ArrowShapeTurnUpLeft,
    ArrowUpRightFromSquare,
    Bars,
    CircleInfo,
    FileText,
    Gear,
    House,
    LogoGithub,
    ShieldCheck,
    Sparkles,
} from "@gravity-ui/icons";
import { Button } from "@heroui/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { ThemeToggle } from "@/components/theme-toggle";

import LOGO_IMG from "@/components/icon.png";
import packageData from "@/package.json" with { type: "json" };

const NAV_ITEMS = [
    { href: "/home", label: "首页", icon: House },
    { href: "/", label: "申请证书", icon: Sparkles },
    { href: "/manage", label: "证书管理", icon: ShieldCheck },
    { href: "/docs", label: "文档", icon: FileText },
    { href: "/settings", label: "设置", icon: Gear },
    { href: "/more", label: "关于", icon: CircleInfo },
];

function normalizePath(pathname) {
    const value = pathname || "/";

    return value === "/" ? value : value.replace(/\/+$/, "");
}

function isActive(pathname, href) {
    const current = normalizePath(pathname);
    const target = normalizePath(href);

    if (target === "/") return current === "/";

    return current === target || current.startsWith(`${target}/`);
}

function Brand({ fill = false, showVersion = false }) {
    return (
        <div className="flex flex-col">
            <Link className={fill ? "block px-1" : ""} href="/">
                <Image
                    alt="Certple"
                    className={fill ? "h-10 w-auto mx-auto" : "h-8 w-auto"}
                    src={LOGO_IMG}
                />
            </Link>
            {showVersion && (
                <div className="pt-2 text-end font-medium font-mono text-xs">
                    {packageData.version}
                </div>
            )}
        </div>
    );
}

function Navigation({ pathname }) {
    return (
        <nav aria-label="主导航" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(pathname, item.href);

                return (
                    <Link
                        key={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`group flex items-center gap-3 rounded-4xl px-4 py-2 text-sm transition-colors ${active
                            ? "bg-accent/24 font-medium text-accent"
                            : "text-muted hover:bg-default hover:text-foreground"
                            }`}
                        href={item.href}
                    >
                        <Icon className="size-4 shrink-0" />
                        <span>{item.label}</span>
                    </Link>
                );
            })}
        </nav>
    );
}

function SidebarFooterItem({ href, children }) {
    return (
        <Link
            className="flex items-center justify-between rounded-4xl px-4 py-2 text-sm text-muted transition-colors hover:bg-default/60 hover:text-foreground"
            href={href}
            rel="noreferrer"
            target="_blank"
            children={children}
        />
    )
}

function SidebarFooter() {
    return (
        <div className="mt-auto border-t border-border/60 pt-4">
            <ThemeToggle />
            <SidebarFooterItem href="https://github.com/zeoseven/certple">
                <span className="flex items-center gap-3">
                    <LogoGithub />
                    GitHub
                </span>
                <ArrowUpRightFromSquare />
            </SidebarFooterItem>
            {process.env.NEXT_PUBLIC_DEMO == "true" && (
                <SidebarFooterItem href="https://v2.certple.zeoseven.com">
                    <span className="flex items-center gap-3">
                        <ArrowShapeTurnUpLeft />
                        返回 2.x
                    </span>
                </SidebarFooterItem>
            )}
        </div>
    );
}

export function SiteShell({ children }) {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);

    useEffect(() => {
        setOpen(false);
    }, [pathname]);

    useEffect(() => {
        document.body.style.overflow = open ? "hidden" : "";

        return () => {
            document.body.style.overflow = "";
        };
    }, [open]);

    return (
        <div className="min-h-dvh bg-background text-foreground lg:flex">
            <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border/60 bg-surface/45 p-4 backdrop-blur lg:flex xl:w-72">
                <Brand fill showVersion />
                <div className="mt-4">
                    <Navigation pathname={pathname} />
                </div>
                <SidebarFooter />
            </aside>

            <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/60 bg-background/80 px-8 backdrop-blur lg:hidden">
                <Brand />
                <Button
                    isIconOnly
                    aria-label="打开导航"
                    size="sm"
                    variant="ghost"
                    onPress={() => setOpen(true)}
                >
                    <Bars className="size-5" />
                </Button>
            </header>

            {open && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <button
                        aria-label="关闭导航"
                        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
                        type="button"
                        onClick={() => setOpen(false)}
                    />
                    <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-border/60 bg-surface p-4 shadow-2xl">
                        <Brand fill showVersion />
                        <div className="mt-4 flex-1 overflow-y-auto">
                            <Navigation pathname={pathname} />
                        </div>
                        <SidebarFooter />
                    </div>
                </div>
            )}

            <main className="min-w-0 flex-1">
                <div className="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-5xl flex-col px-5 pb-10 pt-8 sm:px-8 lg:min-h-dvh lg:px-12 lg:pb-12 lg:pt-14">
                    <div className="flex-1">{children}</div>
                </div>
            </main>
        </div>
    );
}
