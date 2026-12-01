export async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);

        return true;
    } catch {
        try {
            const area = document.createElement("textarea");

            area.value = text;
            area.style.position = "fixed";
            area.style.opacity = "0";
            document.body.appendChild(area);
            area.select();

            const copied = document.execCommand("copy");

            document.body.removeChild(area);

            return copied;
        } catch {
            return false;
        }
    }
}
