import { useState } from "react";
import { Loader2 } from "lucide-react";
import { downloadFile } from "../context/api.context.jsx";
import { useT } from "../i18n/online.js";

// A CSV export link. Exports hold personal data, so the server may first ask for the password ("confirm it's you");
// the download goes through fetch so that step, or an error, shows on the page.
const ExportLink = ({ href, className, children }) => {
    const t = useT();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const download = async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        const res = await downloadFile(href);
        setBusy(false);
        if (!res.success && !res.cancelled) setError(res.message);
    };

    return (
        <span className="inline-flex flex-col items-start gap-1">
            <a href={href} onClick={download} aria-busy={busy} className={className}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{children}
            </a>
            {error && <span role="alert" className="text-xs text-red-600 dark:text-red-400">{t(error)}</span>}
        </span>
    );
};

export default ExportLink;
