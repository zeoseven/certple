"use client";

import { Clouds, Moon, Sun } from "@gravity-ui/icons";
import { Button } from "@heroui/react";
import { useEffect, useState } from "react";

const STORAGE_KEY = "certple-theme";

function applyTheme(theme) {
    const dark = theme === "dark";

    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
}

export function ThemeToggle() {
    const [theme, setTheme] = useState("light");
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const stored = localStorage.getItem(STORAGE_KEY);
        const initial = stored || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

        setTheme(initial);
        applyTheme(initial);
        setMounted(true);
    }, []);

    const toggle = () => {
        const next = theme === "dark" ? "light" : "dark";

        setTheme(next);
        applyTheme(next);
        localStorage.setItem(STORAGE_KEY, next);
    };

    return (
        <div
            className="flex items-center justify-between rounded-4xl px-4 py-2 text-sm text-muted transition-colors hover:bg-default/60 hover:text-foreground hover:cursor-pointer"
            onClick={toggle}
        >
            <span className="flex items-center gap-3">
                <Clouds className="size-4" />
                主题
            </span>
            {mounted && theme === "dark" ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
        </div>
    );
}
