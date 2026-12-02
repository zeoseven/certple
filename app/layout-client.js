"use client"

import { useEffect } from "react";
import { Toast } from "@heroui/react";



export function ToastProvider() {
    return (
        <Toast.Provider />
    )
}



let loadCores = false;
export const LayoutClientScript = () => {

    useEffect(() => {

        if (process.env.NEXT_PUBLIC_DEMO == "true" && !loadCores) {
            loadCores = true;
            const script = document.createElement("script");
            script.src = "https://cores-pub.zeoseven.com/main.js";
            document.head.appendChild(script);
        };

    }, []);

    return null;

};