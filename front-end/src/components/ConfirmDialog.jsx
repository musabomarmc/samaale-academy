/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, HelpCircle, Trash2 } from "lucide-react";
import { tr } from "../i18n/online.js";

// The site's own confirmation box, instead of the browser's plain confirm():
//   if (!(await confirmDialog("Delete this note?"))) return;
//   await confirmDialog({ title, message, confirmLabel, cancelLabel, tone: "danger" | "primary", Icon })
//   points: ["…", "…"] adds a list under the message; typeToConfirm: "Course name" keeps the button off until it is typed
// Resolves true (confirmed) or false (cancelled, Escape or a click outside). <ConfirmHost /> is mounted once in App.

let show = null;
const queue = [];

// Words that make the box red when no tone is given
const DANGER = /\b(delete|remove|suspend|end|cancel|withdraw|discard|tirtir|jooji|ka saar)/i;

export const confirmDialog = (options) => new Promise((resolve) => {
    const o = typeof options === "string" ? { title: options } : { ...options };
    const request = { ...o, resolve };
    if (show) show(request);
    else queue.push(request);
});

export const ConfirmHost = () => {
    // a request made before the host was mounted opens straight away
    const [current, setCurrent] = useState(() => queue.shift() || null);
    const confirmButton = useRef(null);
    const typeInput = useRef(null);
    const lastFocus = useRef(null);
    const [typed, setTyped] = useState("");

    useEffect(() => {
        show = (request) => setCurrent((open) => {
            if (open) { queue.push(request); return open; }
            return request;
        });
        return () => { show = null; };
    }, []);

    const close = (answer) => {
        current?.resolve(answer);
        setTyped("");
        setCurrent(queue.shift() || null);
        lastFocus.current?.focus?.();
    };

    useEffect(() => {
        if (!current) return undefined;
        lastFocus.current = document.activeElement;
        (typeInput.current || confirmButton.current)?.focus();
        const onKey = (e) => {
            if (e.key === "Escape") { e.preventDefault(); close(false); }
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [current]);

    if (!current) return null;
    const danger = current.tone ? current.tone === "danger" : DANGER.test(`${current.confirmLabel || ""} ${current.title || ""}`);
    const Icon = current.Icon || (danger ? (/delete|remove|tirtir/i.test(current.title || "") ? Trash2 : AlertTriangle) : HelpCircle);
    const mustType = typeof current.typeToConfirm === "string" && current.typeToConfirm.trim() !== "";
    const typedOk = !mustType || typed.trim().toLowerCase() === current.typeToConfirm.trim().toLowerCase();

    return (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
            onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
            <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby={current.message ? "confirm-message" : undefined}
                className="animate-fade-in w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-black/5 dark:bg-gray-900 dark:ring-white/10">
                <div className="flex gap-4 p-6">
                    <span className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${danger
                        ? "bg-red-50 text-red-600 ring-1 ring-red-100 dark:bg-red-950/50 dark:text-red-400 dark:ring-red-900/60"
                        : "bg-blue-50 text-blue-600 ring-1 ring-blue-100 dark:bg-blue-950/50 dark:text-blue-400 dark:ring-blue-900/60"}`}>
                        <span aria-hidden className={`absolute inset-0 animate-ping rounded-2xl opacity-20 [animation-iteration-count:1] ${danger ? "bg-red-400" : "bg-blue-400"}`} />
                        <Icon className="relative h-6 w-6" />
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                        <h2 id="confirm-title" className="text-lg font-bold leading-snug text-gray-900 dark:text-white">{current.title}</h2>
                        {current.message && <p id="confirm-message" className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{current.message}</p>}
                        {Array.isArray(current.points) && current.points.length > 0 && (
                            <ul className="mt-3 space-y-1.5 rounded-2xl bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                                {current.points.map((p) => <li key={p}>• {p}</li>)}
                            </ul>
                        )}
                        {mustType && (
                            <label className="mt-4 block">
                                <span className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-300">{tr("Type {{text}} to confirm", { text: `"${current.typeToConfirm}"` })}</span>
                                <input ref={typeInput} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false}
                                    onKeyDown={(e) => { if (e.key === "Enter" && typedOk) { e.preventDefault(); close(true); } }}
                                    className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-red-500 dark:border-gray-700 dark:bg-gray-950 dark:text-white" />
                            </label>
                        )}
                    </div>
                </div>
                <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/80 px-6 py-4 dark:border-gray-800 dark:bg-gray-950/50 sm:flex-row sm:justify-end">
                    <button type="button" onClick={() => close(false)}
                        className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 active:scale-[0.98] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800">
                        {current.cancelLabel || tr("Cancel")}
                    </button>
                    <button ref={confirmButton} type="button" disabled={!typedOk} onClick={() => close(true)}
                        className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-4 ${danger
                            ? "bg-red-600 shadow-red-600/25 hover:bg-red-700 focus-visible:ring-red-500/30"
                            : "bg-blue-600 shadow-blue-600/25 hover:bg-blue-700 focus-visible:ring-blue-500/30"}`}>
                        {current.confirmLabel || (danger ? tr("Yes, continue") : tr("Confirm"))}
                    </button>
                </div>
            </div>
        </div>
    );
};
