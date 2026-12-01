"use client";

import { Spinner } from "@heroui/react";
import { useEffect } from "react";

export default function () {

    useEffect(() => {
        window.location.replace("/home/");
    }, []);

    return (
        <div className="grid min-h-dvh place-items-center bg-background text-foreground">
            <div className="flex items-center gap-3 text-sm text-muted">
                <Spinner color="accent" />
            </div>
        </div>
    );
}
