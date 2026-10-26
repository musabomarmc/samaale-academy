import { useEffect, useState } from "react";
import { Eye, Loader2, Megaphone, MousePointerClick, Pause, Pencil, Play, Plus, Trash2, X } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { Page, Panel, EmptyState } from "../../components/DashboardKit.jsx";
import CourseImageField from "../../components/online/CourseImageField.jsx";
import { LessonAdBreak } from "../../components/ads/ads.jsx";
import { useT, verbatim } from "../../i18n/online.js";
import { formatDate } from "../../utils/format.js";

const PLACEMENTS = [
    { id: "lesson", label: "Before a lesson video", hint: "Free-trial learners see it before a video, and can close it after 5 seconds." },
    { id: "dashboard", label: "Student dashboard", hint: "A banner on the dashboard and My learning." },
    { id: "courses", label: "Course catalog", hint: "A banner above the list of courses." }
];

const STATUS_STYLE = {
    running: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    paused: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    scheduled: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
    ended: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
};
const STATUS_LABEL = { running: "Running", paused: "Paused", scheduled: "Scheduled", ended: "Ended" };

const inputClass = "w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";
const buttonClass = "inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50";

const EMPTY = { title: "", text: "", advertiser: "", cta: "", link: "", image: "", placements: ["lesson"], active: true, startsAt: "", endsAt: "" };
// <input type="date"> works with YYYY-MM-DD
const dateValue = (date) => (date ? new Date(date).toISOString().slice(0, 10) : "");
const formOf = (ad) => ({ ...EMPTY, ...ad, startsAt: dateValue(ad.startsAt), endsAt: dateValue(ad.endsAt) });

const Field = ({ label, hint, children }) => {
    const t = useT();
    return (
        <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">{t(label)}</span>
            {children}
            {hint && <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">{t(hint)}</span>}
        </label>
    );
};

// The form for one ad, with a live preview of the break learners see before a video
const AdForm = ({ initial, onSaved, onCancel }) => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [form, setForm] = useState(initial);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [previewKey, setPreviewKey] = useState(0);
    const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
    const togglePlacement = (id) => setForm((f) => ({ ...f, placements: f.placements.includes(id) ? f.placements.filter((p) => p !== id) : [...f.placements, id] }));

    const save = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const body = { ...form, startsAt: form.startsAt || null, endsAt: form.endsAt ? `${form.endsAt}T23:59:59` : null };
        const res = await AdminRequest(initial.id ? `/ads/${initial.id}` : "/ads", { method: initial.id ? "PATCH" : "POST", body });
        setBusy(false);
        if (res.success) onSaved(res.message);
        else setError(res.message);
    };

    const preview = { id: "preview", title: form.title || t("Your ad title"), text: form.text, advertiser: form.advertiser, image: form.image, link: form.link, cta: form.cta };

    return (
        <form onSubmit={save} className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
                <Field label="Title"><input value={form.title} maxLength={80} required onChange={set("title")} className={inputClass} /></Field>
                <Field label="Text" hint="One or two short sentences."><textarea value={form.text} rows={3} maxLength={240} onChange={set("text")} className={inputClass} /></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Advertiser" hint="Who the ad is for, e.g. a company name."><input value={form.advertiser} maxLength={60} onChange={set("advertiser")} className={inputClass} /></Field>
                    <Field label="Button text" hint="Default: Learn more"><input value={form.cta} maxLength={30} onChange={set("cta")} className={inputClass} /></Field>
                </div>
                <Field label="Link" hint="Starts with https://, or / for a page of this site (for example /pricing). Leave empty for no button.">
                    <input value={form.link} maxLength={500} onChange={set("link")} placeholder="https://" className={inputClass} />
                </Field>
                <CourseImageField kind="ad" value={form.image} onChange={(image) => setForm((f) => ({ ...f, image }))} />

                <fieldset>
                    <legend className="mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">{t("Where it appears")}</legend>
                    <div className="space-y-2">
                        {PLACEMENTS.map((p) => (
                            <label key={p.id} className="flex items-start gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                                <input type="checkbox" checked={form.placements.includes(p.id)} onChange={() => togglePlacement(p.id)} className="mt-1 h-4 w-4" />
                                <span><span className="block text-sm font-semibold text-gray-900 dark:text-white">{t(p.label)}</span><span className="block text-xs text-gray-500 dark:text-gray-400">{t(p.hint)}</span></span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Starts on" hint="Empty = now"><input type="date" value={form.startsAt} onChange={set("startsAt")} className={inputClass} /></Field>
                    <Field label="Ends on" hint="Empty = until you stop it"><input type="date" value={form.endsAt} min={form.startsAt || undefined} onChange={set("endsAt")} className={inputClass} /></Field>
                </div>
                <label className="flex items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                    <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} className="h-4 w-4" />
                    {t("Show this ad (untick to pause it)")}
                </label>

                {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{t(error)}</p>}
                <div className="flex flex-wrap gap-2">
                    <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />} {t("Save ad")}</button>
                    <button type="button" onClick={onCancel} className={buttonClass}>{t("Cancel")}</button>
                </div>
            </div>

            <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">{t("Preview: before a lesson video")}</p>
                <LessonAdBreak key={previewKey} ad={preview} onDone={() => {}} />
                <button type="button" onClick={() => setPreviewKey((k) => k + 1)} className={buttonClass}><Play className="h-4 w-4" /> {t("Replay the countdown")}</button>
            </div>
        </form>
    );
};

const Ads = () => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [ads, setAds] = useState(null);
    const [editing, setEditing] = useState(null);   // an ad's form values, or null
    const [message, setMessage] = useState(null);
    const [loadError, setLoadError] = useState("");

    const load = () => AdminRequest("/ads", { method: "GET" }).then((res) => {
        if (res.success) setAds(res.data);
        else setLoadError(res.message);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { load(); }, []);

    const saved = (text) => { setEditing(null); setMessage({ type: "success", text }); load(); };
    const fail = (res) => !res.success && setMessage({ type: "error", text: res.message });
    const toggle = async (ad) => {
        const res = await AdminRequest(`/ads/${ad.id}`, { method: "PATCH", body: { active: !ad.active } });
        fail(res);
        load();
    };
    const remove = async (ad) => {
        if (!window.confirm(t("Delete the ad \"{{title}}\"? This cannot be undone.", { title: ad.title }))) return;
        const res = await AdminRequest(`/ads/${ad.id}`, { method: "DELETE" });
        if (res.success) setMessage({ type: "success", text: res.message });
        else fail(res);
        load();
    };

    const total = (field) => (ads || []).reduce((sum, ad) => sum + ad[field], 0);
    const rate = (ad) => (ad.views ? `${((ad.clicks / ad.views) * 100).toFixed(1)}%` : "—");

    return (
        <Page>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">{t("Advertising")}</h1>
                    <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">{t("Ads appear for visitors and learners without a paid plan. Learners with a paid plan, teachers and admins never see them.")}</p>
                </div>
                {!editing && (
                    <button type="button" onClick={() => { setMessage(null); setEditing(EMPTY); }} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                        <Plus className="h-4 w-4" /> {t("New ad")}</button>
                )}
            </div>

            {message && <p role="status" className={`rounded-xl px-4 py-3 text-sm ${message.type === "error" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>{t(message.text)}</p>}

            {editing ? (
                <Panel title={editing.id ? "Edit ad" : "New ad"} action={<button type="button" onClick={() => setEditing(null)} aria-label={t("Close")} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"><X className="h-4 w-4" /></button>}>
                    <AdForm initial={editing} onSaved={saved} onCancel={() => setEditing(null)} />
                </Panel>
            ) : !ads ? (
                loadError ? <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{t(loadError)}</p>
                    : <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : (
                <>
                    <div className="grid gap-4 sm:grid-cols-3">
                        {[
                            [Megaphone, "Ads", ads.length],
                            [Eye, "Times shown", total("views")],
                            [MousePointerClick, "Clicks", total("clicks")]
                        ].map(([Icon, label, value]) => (
                            <div key={label} className="rounded-2xl border border-gray-200/80 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                                <Icon className="h-5 w-5 text-blue-600" />
                                <p className="mt-3 text-3xl font-extrabold text-gray-900 dark:text-white">{value}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{t(label)}</p>
                            </div>
                        ))}
                    </div>

                    {ads.length ? (
                        <ul className="space-y-4">
                            {ads.map((ad) => (
                                <li key={ad.id} className="flex flex-col gap-4 rounded-2xl border border-gray-200/80 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:flex-row sm:items-center">
                                    {ad.image
                                        ? <img src={ad.image} alt="" className="h-24 w-full rounded-xl object-cover sm:w-40" />
                                        : <span className="flex h-24 w-full items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white sm:w-40"><Megaphone className="h-7 w-7" /></span>}
                                    <div className="min-w-0 flex-1">
                                        <p className="flex flex-wrap items-center gap-2">
                                            <strong className="text-gray-900 dark:text-white">{verbatim(ad.title)}</strong>
                                            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[ad.status]}`}>{t(STATUS_LABEL[ad.status])}</span>
                                        </p>
                                        {ad.text && <p className="mt-0.5 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">{verbatim(ad.text)}</p>}
                                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                            {ad.placements.map((p) => t(PLACEMENTS.find((x) => x.id === p)?.label || p)).join(" · ")}
                                            {(ad.startsAt || ad.endsAt) && ` · ${ad.startsAt ? formatDate(ad.startsAt) : t("now")} → ${ad.endsAt ? formatDate(ad.endsAt) : t("no end date")}`}
                                        </p>
                                        <p className="mt-1 text-xs font-medium text-gray-700 dark:text-gray-300">
                                            {t("{{views}} shown · {{clicks}} clicks · {{rate}} click rate", { views: ad.views, clicks: ad.clicks, rate: rate(ad) })}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 flex-wrap gap-2">
                                        <button type="button" onClick={() => { setMessage(null); setEditing(formOf(ad)); }} className={buttonClass}><Pencil className="h-4 w-4" /> {t("Edit")}</button>
                                        <button type="button" onClick={() => toggle(ad)} className={buttonClass}>
                                            {ad.active ? <><Pause className="h-4 w-4" /> {t("Pause")}</> : <><Play className="h-4 w-4" /> {t("Resume")}</>}</button>
                                        <button type="button" onClick={() => remove(ad)} aria-label={t("Delete")} className="rounded-xl p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <Panel>
                            <EmptyState Icon={Megaphone} title="No ads yet" text="Create your first ad. Until then, nobody sees an ad and videos start straight away." />
                        </Panel>
                    )}
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("Tip: to see an ad as a learner does, open the site in a private window without signing in (banners) or with a free-trial account (before a video).")}</p>
                </>
            )}
        </Page>
    );
};

export default Ads;
