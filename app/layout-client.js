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

        if (window.location.hostname == "certple.zeoseven.com" && !loadCores) {
            loadCores = true;
            const script = document.createElement("script");
            script.src = "https://cores-pub.zeoseven.com/main.js";
            document.head.appendChild(script);
        };

    }, []);

    return null;

};