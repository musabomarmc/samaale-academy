import { useEffect, useState } from "react";
import { Check, Loader2, Pencil, Tag, Trash2, X } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { inputClass } from "../online/onlineKit.jsx";
import { Modal } from "../online/teachingKit.jsx";
import { CATEGORIES, registerCategories } from "./courses.js";
import { confirmDialog } from "../components/ConfirmDialog.jsx";
import { useT } from "../i18n/online.js";

// Admins: rename or delete the categories of the self-paced courses. A category that courses use can only be deleted
// after choosing where its courses go.
const CategoryManager = ({ onClose, onChanged }) => {
    const t = useT();
    const { OfflineRequest } = useApi();
    const [data, setData] = useState(null);
    const [editing, setEditing] = useState(null);       // { id, label }
    const [moving, setMoving] = useState(null);         // { id, label, courses, moveTo }
    const [busy, setBusy] = useState("");
    const [message, setMessage] = useState(null);
    const [round, setRound] = useState(0);

    useEffect(() => {
        let cancelled = false;
        fetch("/api/offline/categories").then((r) => r.json()).then((res) => !cancelled && setData(res)).catch(() => {});
        return () => { cancelled = true; };
    }, [round]);

    // refresh the shared list so every page (catalog tabs, the course form) sees the change
    const refresh = (res) => {
        setMessage({ ok: res.success, text: res.message });
        if (!res.success) return;
        fetch("/api/offline/categories").then((r) => r.json()).then((fresh) => {
            if (fresh.success) registerCategories(fresh.data);
            onChanged?.();
            setRound((n) => n + 1);
        });
    };

    const rename = async () => {
        if (!editing || editing.label.trim().length < 2) return;
        setBusy(editing.id);
        const res = await OfflineRequest(`/manage/categories/${editing.id}`, { method: "PUT", body: { label: editing.label } });
        setBusy("");
        if (res.success) setEditing(null);
        refresh(res);
    };
    const remove = async (c, moveTo) => {
        if (!moveTo && !(await confirmDialog({ title: t("Delete the category \"{{label}}\"?", { label: c.label }), message: t("It disappears from the catalog tabs and the course form."), confirmLabel: t("Delete"), tone: "danger" }))) return;
        setBusy(c.id);
        const res = await OfflineRequest(`/manage/categories/${c.id}`, { method: "DELETE", body: moveTo ? { moveTo } : {} });
        setBusy("");
        if (res.code === "IN_USE") return setMoving({ ...c, courses: res.courses, moveTo: "" });
        setMoving(null);
        refresh(res);
    };


    return (
        <Modal title={t("Manage categories")} subtitle={t("Rename or delete the categories of the self-paced courses")} Icon={Tag} onClose={onClose}>
            <div className="space-y-4">
                {message && <p role="status" className={`rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"}`}>{t(message.text)}</p>}
                {!data ? <div className="flex justify-center py-6 sm:py-10"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div> : (
                    <>
                        <div>
                            {!data.data.length ? <p className="rounded-xl border border-dashed border-gray-300 px-4 py-6 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">{t("No categories yet. Use + New category in the course form.")}</p> : (
                                <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
                                    {data.data.map((c) => (
                                        <li key={c.id} className="p-3">
                                            {editing?.id === c.id ? (
                                                <div className="flex items-center gap-2">
                                                    <input autoFocus value={editing.label} maxLength={40} onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                                                        onKeyDown={(e) => { if (e.key === "Enter") rename(); if (e.key === "Escape") setEditing(null); }} className={`${inputClass} py-2`} aria-label={t("Category name")} />
                                                    <button type="button" onClick={rename} disabled={busy === c.id || editing.label.trim().length < 2} aria-label={t("Save")} className="rounded-lg bg-violet-600 p-2 text-white disabled:opacity-50">{busy === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}</button>
                                                    <button type="button" onClick={() => setEditing(null)} aria-label={t("Cancel")} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><X className="h-4 w-4" /></button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-3">
                                                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300"><Tag className="h-4 w-4" /></span>
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate font-semibold text-gray-900 dark:text-white">{t(c.label)}</span>
                                                        <span className="text-xs text-gray-500 dark:text-gray-400">{c.courses === 1 ? t("1 course") : t("{{n}} courses", { n: c.courses })} · /courses/{c.id}</span>
                                                    </span>
                                                    <button type="button" onClick={() => setEditing({ id: c.id, label: c.label })} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"><Pencil className="h-3.5 w-3.5" /> {t("Rename")}</button>
                                                    <button type="button" onClick={() => remove(c)} disabled={busy === c.id} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40">{busy === c.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />} {t("Delete")}</button>
                                                </div>
                                            )}
                                            {/* courses use it: choose where they go */}
                                            {moving?.id === c.id && (
                                                <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                                                    <p className="font-semibold">{t("{{n}} course(s) use this category. Move them to:", { n: moving.courses })}</p>
                                                    <div className="mt-2 flex flex-wrap gap-2">
                                                        <select value={moving.moveTo} onChange={(e) => setMoving({ ...moving, moveTo: e.target.value })} className={`${inputClass} w-auto flex-1 py-2`} aria-label={t("Move the courses to")}>
                                                            <option value="">{t("Choose a category")}</option>
                                                            {CATEGORIES.filter((x) => x.id !== c.id).map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                                                        </select>
                                                        <button type="button" disabled={!moving.moveTo || busy === c.id} onClick={() => remove(c, moving.moveTo)} className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                                                            {busy === c.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />} {t("Move and delete")}</button>
                                                        <button type="button" onClick={() => setMoving(null)} className="rounded-xl px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-white/60 dark:text-gray-300">{t("Cancel")}</button>
                                                    </div>
                                                </div>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </>
                )}
            </div>
        </Modal>
    );
};

export default CategoryManager;
