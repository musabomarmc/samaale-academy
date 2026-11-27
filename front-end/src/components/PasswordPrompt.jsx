/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
import { tr } from "../i18n/online.js";

// "Confirm it's you": asks for the password before a risky action (the server answered REAUTH_REQUIRED).
//   const ok = await confirmIdentity(verify)   // verify(password) → { success, message }
// Resolves true once the password was accepted, false when cancelled. <PasswordPromptHost /> is mounted once in App.
// Several requests needing it at the same moment share one prompt.

let show = null;
let pending = null;

export const confirmIdentity = (verify) => {
    if (pending) return pending;
    pending = new Promise((resolve) => {
        const request = { verify, resolve: (ok) => { pending = null; resolve(ok); } };
        if (show) show(request);
        else request.resolve(false);
    });
    return pending;
};

export const PasswordPromptHost = () => {
    const [current, setCurrent] = useState(null);
    const [password, setPassword] = useState("");
    const [visible, setVisible] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const input = useRef(null);

    useEffect(() => {
        show = (request) => { setPassword(""); setError(""); setVisible(false); setCurrent(request); };
        return () => { show = null; };
    }, []);

    const close = (ok) => {
        current?.resolve(ok);
        setCurrent(null);
        setPassword("");
    };

    useEffect(() => {
        if (!current) return undefined;
        input.current?.focus();
        const onKey = (e) => { if (e.key === "Escape" && !busy) close(false); };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [current, busy]);

    const submit = async (e) => {
        e.preventDefault();
        if (!password) return setError(tr("Enter your password"));
        setBusy(true);
        setError("");
        const res = await current.verify(password);
        setBusy(false);
        if (res.success) close(true);
        else { setError(res.message || tr("That password is not correct")); setPassword(""); input.current?.focus(); }
    };

    if (!current) return null;
    return (
        <div className="fixed inset-0 z-[110] flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
            onMouseDown={(e) => e.target === e.currentTarget && !busy && close(false)}>
            <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="reauth-title"
                className="animate-fade-in w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-black/5 dark:bg-gray-900 dark:ring-white/10">
                <div className="flex gap-4 p-6">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-100 dark:bg-amber-950/50 dark:text-amber-400 dark:ring-amber-900/60">
                        <LockKeyhole className="h-6 w-6" />
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                        <h2 id="reauth-title" className="text-lg font-bold leading-snug text-gray-900 dark:text-white">{tr("Confirm it's you")}</h2>
                        <p className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{tr("This is a sensitive action. Enter your password to continue; you will not be asked again for a few minutes.")}</p>
                        <label className="mt-4 block">
                            <span className="sr-only">{tr("Password")}</span>
                            <span className="relative block">
                                <input ref={input} type={visible ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
                                    placeholder={tr("Your password")} aria-invalid={Boolean(error)} aria-describedby={error ? "reauth-error" : undefined}
                                    className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 pr-11 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 dark:border-gray-700 dark:bg-gray-950 dark:text-white" />
                                <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? tr("Hide password") : tr("Show password")}
                                    className="absolute inset-y-0 right-0 grid w-11 place-items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                                    {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </span>
                        </label>
                        {error && <p id="reauth-error" role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
                    </div>
                </div>
                <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/80 px-6 py-4 dark:border-gray-800 dark:bg-gray-950/50 sm:flex-row sm:justify-end">
                    <button type="button" disabled={busy} onClick={() => close(false)}
                        className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800">
                        {tr("Cancel")}
                    </button>
                    <button type="submit" disabled={busy}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-60">
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />} {tr("Confirm")}
                    </button>
                </div>
            </form>
        </div>
    );
};
