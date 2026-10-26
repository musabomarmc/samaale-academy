import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Eye, ExternalLink, FileText, Loader2, Pencil, Plus, RotateCcw, Send, ShieldCheck, Trash2 } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { Page, Panel } from "../../components/DashboardKit.jsx";
import LegalSections from "../../components/legal/LegalSections.jsx";
import { LEGAL_PAGES, formatDate } from "../../components/legal/legal.js";
import { useT, rich } from "../../i18n/online.js";

const ICONS = { terms: FileText, privacy: ShieldCheck };
const draftOf = (doc) => ({ title: doc.title, intro: doc.intro || "", sections: doc.sections.map((s) => ({ ...s })) });
const sameDraft = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const inputClass = "w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

// Admin → Legal pages: edit the Terms of Use and Privacy Policy and publish a new version
const LegalEditor = () => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [slug, setSlug] = useState("terms");
    const [doc, setDoc] = useState(null);       // what is published now
    const [draft, setDraft] = useState(null);   // what the admin is editing
    const [preview, setPreview] = useState(false);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null); // { type, text }

    const dirty = doc && draft && !sameDraft(draftOf(doc), draft);

    useEffect(() => {
        let cancelled = false;
        AdminRequest(`/legal/${slug}`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) {
                setDoc(res.data);
                setDraft(draftOf(res.data));
            } else setMessage({ type: "error", text: res.message });
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [slug]);

    // Warn before leaving the page with unpublished changes
    useEffect(() => {
        if (!dirty) return;
        const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    const switchTo = (next) => {
        if (next === slug) return;
        if (dirty && !window.confirm(t("You have changes that are not published. Discard them?"))) return;
        setDoc(null);
        setDraft(null);
        setPreview(false);
        setMessage(null);
        setSlug(next);
    };

    const setSection = (index, field, value) =>
        setDraft((d) => ({ ...d, sections: d.sections.map((s, i) => (i === index ? { ...s, [field]: value } : s)) }));
    const move = (index, step) => setDraft((d) => {
        const sections = [...d.sections];
        [sections[index], sections[index + step]] = [sections[index + step], sections[index]];
        return { ...d, sections };
    });
    const remove = (index) => {
        if (!window.confirm(t("Remove section {{v0}}, \"{{v1}}\"?", { v0: index + 1, v1: draft.sections[index].heading || "untitled" }))) return;
        setDraft((d) => ({ ...d, sections: d.sections.filter((_, i) => i !== index) }));
    };
    const add = () => setDraft((d) => ({ ...d, sections: [...d.sections, { heading: "", body: "" }] }));

    const publish = async () => {
        setBusy(true);
        setMessage(null);
        const res = await AdminRequest(`/legal/${slug}`, { method: "PUT", body: draft });
        setBusy(false);
        if (!res.success) return setMessage({ type: "error", text: res.message });
        setDoc(res.data);
        setDraft(draftOf(res.data));
        setMessage({ type: "success", text: t("{{message}}. Visitors now see the new text.", { message: res.message }) });
    };

    return (
        <Page>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">{t("Legal pages")}</h1>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t("Edit the Terms of Use and Privacy Policy. Publishing updates the public page straight away.")}</p>
                </div>
                <div className="inline-flex gap-1 rounded-2xl bg-gray-100 dark:bg-gray-800 p-1">
                    {Object.entries(LEGAL_PAGES).map(([key, page]) => {
                        const Icon = ICONS[key];
                        return (
                            <button key={key} type="button" onClick={() => switchTo(key)} aria-pressed={key === slug}
                                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${key === slug ? "bg-white dark:bg-gray-900 text-blue-700 dark:text-sky-400 shadow" : "text-gray-600 dark:text-gray-400 hover:text-gray-900"}`}>
                                <Icon className="h-4 w-4" /> {t(page.title)}
                            </button>
                        );
                    })}
                </div>
            </div>

            {message && (
                <p role="status" className={`rounded-xl px-4 py-3 text-sm ${message.type === "error" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>{t(message.text)}</p>
            )}

            {!draft ? (
                <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : (
                <>
                    {/* Status and actions */}
                    <div className="sticky top-2 z-10 flex flex-col gap-3 rounded-2xl bg-white/95 dark:bg-gray-900/95 p-4 shadow-md ring-1 ring-black/5 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            <strong className="text-gray-900 dark:text-white">{t("Version {{n}}", { n: doc.version })}</strong>
                            {doc.isDefault ? t(" · the built-in text (not edited yet)") : t(" · published {{v0}}{{v1}}", {
                                v0: formatDate(doc.publishedAt),
                                v1: doc.updatedBy ? ` by ${doc.updatedBy}` : ""
                            })}
                            {dirty && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{t("Unpublished changes")}</span>}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <Link to={LEGAL_PAGES[slug].path} target="_blank" className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800">
                                <ExternalLink className="h-4 w-4" /> {t("View page")}</Link>
                            <button type="button" onClick={() => setPreview((p) => !p)} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800">
                                {preview ? <><Pencil className="h-4 w-4" /> {t("Edit")}</> : <><Eye className="h-4 w-4" /> {t("Preview")}</>}
                            </button>
                            <button type="button" disabled={!dirty || busy} onClick={() => setDraft(draftOf(doc))}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50">
                                <RotateCcw className="h-4 w-4" /> {t("Discard")}</button>
                            <button type="button" disabled={!dirty || busy} onClick={publish}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {t("Publish changes")}</button>
                        </div>
                    </div>

                    {preview ? (
                        <div className="rounded-3xl bg-white p-6 sm:p-10 shadow-sm ring-1 ring-black/5">
                            <h2 className="text-3xl font-extrabold tracking-tight text-gray-900">{draft.title || t("Untitled")}</h2>
                            {draft.intro && <p className="mt-5 text-lg leading-relaxed text-gray-700">{draft.intro}</p>}
                            <hr className="my-8 border-gray-100" />
                            <LegalSections translate={false} items={draft.sections.map((section, index) => ({ section: { heading: section.heading || t("Untitled section"), body: section.body || "" }, index }))} />
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <Panel title={t("Page heading")}>
                                <div className="space-y-4">
                                    <label className="block">
                                        <span className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("Title")}</span>
                                        <input value={draft.title} maxLength={120} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} className={inputClass} />
                                    </label>
                                    <label className="block">
                                        <span className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("Introduction")}</span>
                                        <textarea value={draft.intro} rows={3} maxLength={2000} onChange={(e) => setDraft((d) => ({ ...d, intro: e.target.value }))} className={inputClass} />
                                    </label>
                                </div>
                            </Panel>

                            <p className="rounded-xl bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-sm text-blue-800 dark:text-blue-300">{rich(t("Formatting: leave a blank line between paragraphs, start a line with <dash>- </dash> for a bullet point, use <bold>**bold**</bold>, and <link>[link text](/pricing)</link> for links."), { dash: (x) => <code className="font-mono">{x}</code>, bold: (x) => <code className="font-mono">{x}</code>, link: (x) => <code className="font-mono">{x}</code> })}</p>

                            {draft.sections.map((section, index) => (
                                <div key={index} className="rounded-2xl bg-white dark:bg-gray-900 p-5 shadow-sm ring-1 ring-black/5 dark:ring-white/10">
                                    <div className="flex items-center gap-3">
                                        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500 text-sm font-extrabold text-white">{index + 1}</span>
                                        <input value={section.heading} maxLength={120} placeholder={t("Section heading")} aria-label={t("Section {{v0}} heading", { v0: index + 1 })}
                                            onChange={(e) => setSection(index, "heading", e.target.value)} className={`${inputClass} font-semibold`} />
                                        <div className="flex flex-shrink-0 gap-1">
                                            <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={t("Move up")} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                                            <button type="button" onClick={() => move(index, 1)} disabled={index === draft.sections.length - 1} aria-label={t("Move down")} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                                            <button type="button" onClick={() => remove(index)} aria-label={t("Remove section")} className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
                                        </div>
                                    </div>
                                    <textarea value={section.body} rows={Math.min(16, Math.max(4, section.body.split("\n").length + 1))} maxLength={8000}
                                        placeholder={t("Section text")} aria-label={t("Section {{v0}} text", { v0: index + 1 })}
                                        onChange={(e) => setSection(index, "body", e.target.value)} className={`${inputClass} mt-3 font-mono text-[13px] leading-relaxed`} />
                                </div>
                            ))}

                            <button type="button" onClick={add}
                                className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-700 py-4 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:border-blue-400 hover:text-blue-600 transition">
                                <Plus className="h-4 w-4" /> {t("Add a section")}</button>
                        </div>
                    )}
                </>
            )}
        </Page>
    );
};

export default LegalEditor;
