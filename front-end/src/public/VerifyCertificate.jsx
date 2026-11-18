import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BadgeCheck, Loader2, Search, XCircle } from "lucide-react";
import { CertificateSheet } from "../billing/Certificate.jsx";
import { useT } from "../i18n/online.js";

// Public page: check that a certificate code is genuine
const VerifyCertificate = () => {
    const t = useT();
    const { code } = useParams();
    const navigate = useNavigate();
    const [input, setInput] = useState(code || "");
    const [result, setResult] = useState(null);

    useEffect(() => {
        if (!code) return;
        let cancelled = false;
        fetch(`/api/public/certificates/${encodeURIComponent(code)}`)
            .then((res) => res.json())
            .then((res) => !cancelled && setResult({ code, ...res }))
            .catch(() => !cancelled && setResult({ code, success: false, message: "Could not reach the server" }));
        return () => { cancelled = true; };
    }, [code]);

    const current = code && result?.code === code ? result : null;

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
            <h1 className="text-3xl font-extrabold text-center text-gray-900 dark:text-white">{t("Verify a certificate")}</h1>
            <p className="text-center text-gray-500 dark:text-gray-400 mt-2">{t("Enter the code printed on a Samaale Academy certificate.")}</p>
            <form onSubmit={(e) => { e.preventDefault(); if (input.trim()) navigate(`/verify/${input.trim().toUpperCase()}`); }}
                className="mt-6 max-w-md mx-auto flex gap-2">
                <input value={input} onChange={(e) => setInput(e.target.value.toUpperCase())} placeholder={t("SA-XXXX-XXXX")} aria-label={t("Certificate code")}
                    className="flex-1 px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white font-mono outline-none focus:ring-2 focus:ring-blue-500" />
                <button type="submit" className="px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-2"><Search size={16} /> {t("Verify")}</button>
            </form>

            {code && !current && <div className="flex justify-center py-10 sm:py-16"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>}
            {current?.success && (
                <div className="mt-6 sm:mt-10">
                    <p className="mb-6 flex items-center justify-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <BadgeCheck className="h-5 w-5" /> {t("Genuine certificate issued to {{name}}", { name: current.data.name })}
                    </p>
                    <CertificateSheet cert={current.data} />
                </div>
            )}
            {current && !current.success && (
                <p className="mt-6 sm:mt-10 flex items-center justify-center gap-2 text-red-600 dark:text-red-400 font-semibold">
                    <XCircle className="h-5 w-5" /> {t(current.message || "No certificate with this code")}
                </p>
            )}
        </div>
    );
};

export default VerifyCertificate;
