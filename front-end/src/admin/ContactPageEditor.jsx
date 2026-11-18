import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, ExternalLink, Loader2, Mail, MapPin, MessageSquareText, Phone, Plus, Save, Sparkles, Trash2, Undo2 } from "lucide-react";
import { BsWhatsapp } from "react-icons/bs";
import { useApi } from "../context/api.context.jsx";
import { Page } from "../components/DashboardKit.jsx";
import { inputClass, labelClass } from "../online/onlineKit.jsx";
import { useT } from "../i18n/online.js";

// Admin → Contact page: what /contact shows, the office address and its map. Every part can be switched on or off.

const PARTS = [
    { key: "form", label: "Message form", text: "Visitors write to the academy; messages arrive in Admin → Inbox", Icon: MessageSquareText, tone: "bg-blue-50 text-blue-600 dark:bg-blue-950/50" },
    { key: "whatsapp", label: "WhatsApp", text: "A chat button and the number", Icon: BsWhatsapp, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50" },
    { key: "phone", label: "Phone", text: "A call button and the number", Icon: Phone, tone: "bg-sky-50 text-sky-600 dark:bg-sky-950/50" },
    { key: "email", label: "Email", text: "The academy's email address", Icon: Mail, tone: "bg-rose-50 text-rose-600 dark:bg-rose-950/50" },
    { key: "address", label: "Address", text: "Where the office is", Icon: MapPin, tone: "bg-amber-50 text-amber-600 dark:bg-amber-950/50" },
    { key: "map", label: "Map", text: "A Google map of the address, with directions", Icon: MapPin, tone: "bg-orange-50 text-orange-600 dark:bg-orange-950/50" },
    { key: "hours", label: "Office hours", text: "When people can call or visit", Icon: Clock, tone: "bg-violet-50 text-violet-600 dark:bg-violet-950/50" },
    { key: "assistant", label: "Samaale AI", text: "A button that opens the AI assistant", Icon: Sparkles, tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50" }
];

const Switch = ({ on, onChange, label }) => (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
        className={`relative h-6 w-11 flex-shrink-0 rounded-full transition ${on ? "bg-emerald-500" : "bg-gray-300 dark:bg-gray-700"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
);

const Card = ({ title, text, children, action }) => (
    <section className="rounded-3xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
            <div>
                <h2 className="font-bold text-gray-900 dark:text-white">{title}</h2>
                {text && <p className="text-sm text-gray-500 dark:text-gray-400">{text}</p>}
            </div>
            {action}
        </div>
        {children}
    </section>
);

// The same reading of the map address as the server (utils/contactPage.js), for the live preview
const mapTarget = (raw = "") => {
    const value = raw.trim();
    const coords = /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/.exec(value) || /^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/.exec(value);
    if (coords) return `${coords[1]},${coords[2]}`;
    if (/^https?:\/\//i.test(value)) {
        try {
            const url = new URL(value);
            const q = url.searchParams.get("q") || url.searchParams.get("query");
            if (q) return q;
            const place = /\/maps\/place\/([^/]+)/.exec(url.pathname);
            if (place) return decodeURIComponent(place[1]).replace(/\+/g, " ");
        } catch { /* not a link */ }
        return "";
    }
    return value;
};

const ContactPageEditor = () => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [saved, setSaved] = useState(null);
    const [form, setForm] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        let cancelled = false;
        AdminRequest("/contact-page", { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) { setSaved(res.data); setForm(res.data); } else setError(res.message);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const dirty = useMemo(() => form && saved && JSON.stringify(form) !== JSON.stringify(saved), [form, saved]);

    if (error) return <Page><p className="rounded-2xl bg-red-50 p-6 text-red-700 dark:bg-red-950/30 dark:text-red-300">{t(error)}</p></Page>;
    if (!form) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;

    const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setMessage(null); };
    const setShow = (key, on) => set({ show: { ...form.show, [key]: on } });
    const setHour = (i, patch) => set({ hours: form.hours.map((h, j) => (j === i ? { ...h, ...patch } : h)) });
    const target = mapTarget(form.mapQuery || form.address);
    const onCount = PARTS.filter((p) => form.show[p.key]).length;

    const save = async () => {
        setBusy(true);
        const res = await AdminRequest("/contact-page", { method: "PUT", body: form });
        setBusy(false);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) { setSaved(res.data); setForm(res.data); }
    };

    return (
        <Page>
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <Link to="/admin/dashboard" className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">{t("← Admin dashboard")}</Link>
                    <h1 className="mt-1 flex items-center gap-3 text-3xl font-extrabold text-gray-900 dark:text-white"><MapPin className="h-7 w-7 text-amber-500" /> {t("Contact page")}</h1>
                    <p className="mt-1 max-w-2xl text-gray-500 dark:text-gray-400">{t("Choose what the Contact page shows, set your office address and its map. Parts you switch off disappear from the page.")}</p>
                </div>
                <a href="/contact" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800">
                    <ExternalLink className="h-4 w-4" /> {t("View the page")}
                </a>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
                {/* on / off */}
                <Card title={t("What the page shows")} text={t("{{on}} of {{all}} parts are on", { on: onCount, all: PARTS.length })}>
                    <ul className="space-y-3">
                        {PARTS.map((p) => (
                            <li key={p.key} className="flex items-center gap-3">
                                <span className={`grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl ${p.tone}`}><p.Icon className="h-4 w-4" /></span>
                                <span className="min-w-0 flex-1">
                                    <span className={`block text-sm font-semibold ${form.show[p.key] ? "text-gray-900 dark:text-white" : "text-gray-400"}`}>{t(p.label)}</span>
                                    <span className="block text-xs text-gray-500 dark:text-gray-400">{t(p.text)}</span>
                                </span>
                                <Switch on={form.show[p.key]} onChange={(on) => setShow(p.key, on)} label={t(p.label)} />
                            </li>
                        ))}
                    </ul>
                </Card>

                <div className="space-y-6">
                    <Card title={t("Address and map")} text={t("Type the address, or paste a Google Maps link or coordinates (e.g. 2.0469, 45.3182) for an exact pin.")}>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="block">
                                <span className={labelClass}>{t("Address shown on the page")}</span>
                                <input value={form.address} maxLength={200} onChange={(e) => set({ address: e.target.value })} placeholder={t("e.g. KM4, Hodan, Mogadishu, Somalia")} className={inputClass} />
                            </label>
                            <label className="block">
                                <span className={labelClass}>{t("Map location (optional)")}</span>
                                <input value={form.mapQuery} maxLength={500} onChange={(e) => set({ mapQuery: e.target.value })} placeholder={t("Empty = the address")} className={inputClass} />
                            </label>
                        </div>
                        <label className="mt-4 flex items-center gap-3">
                            <span className={`${labelClass} mb-0`}>{t("Zoom")}</span>
                            <input type="range" min={3} max={20} value={form.mapZoom} onChange={(e) => set({ mapZoom: Number(e.target.value) })} className="flex-1 accent-amber-500" aria-label={t("Zoom")} />
                            <span className="w-8 text-right text-sm tabular-nums text-gray-500">{form.mapZoom}</span>
                        </label>
                        {target ? (
                            <iframe title={t("Map preview")} src={`https://www.google.com/maps?q=${encodeURIComponent(target)}&z=${form.mapZoom}&output=embed`} loading="lazy"
                                className={`mt-4 block h-64 w-full rounded-2xl border-0 ${form.show.map ? "" : "opacity-40 grayscale"}`} />
                        ) : (
                            <p className="mt-4 rounded-2xl border border-dashed border-amber-300 bg-amber-50/50 p-6 text-center text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">{t("Add an address to see the map.")}</p>
                        )}
                        {!form.show.map && <p className="mt-2 text-xs text-gray-500">{t("The map is switched off: visitors do not see it.")}</p>}
                    </Card>

                    <Card title={t("Contact details")}>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <label className="block">
                                <span className={labelClass}>{t("WhatsApp")}</span>
                                <input value={form.whatsapp} inputMode="tel" onChange={(e) => set({ whatsapp: e.target.value })} placeholder="+252 61 …" className={`${inputClass} font-mono`} />
                            </label>
                            <label className="block">
                                <span className={labelClass}>{t("Phone")}</span>
                                <input value={form.phone} inputMode="tel" onChange={(e) => set({ phone: e.target.value })} placeholder="+252 61 …" className={`${inputClass} font-mono`} />
                            </label>
                            <label className="block">
                                <span className={labelClass}>{t("Email")}</span>
                                <input type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} placeholder="info@…" className={inputClass} />
                            </label>
                        </div>
                        <label className="mt-4 block">
                            <span className={labelClass}>{t("Reply time")}</span>
                            <input value={form.responseNote} maxLength={200} onChange={(e) => set({ responseNote: e.target.value })} placeholder={t("e.g. We usually reply within 24 hours.")} className={inputClass} />
                        </label>
                    </Card>

                    <Card title={t("Office hours")} text={t("Up to 7 rows. Write \"Closed\" for days you are closed.")}
                        action={form.hours.length < 7 && <button type="button" onClick={() => set({ hours: [...form.hours, { days: "", time: "" }] })} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"><Plus className="h-3.5 w-3.5" /> {t("Add row")}</button>}>
                        <ul className="space-y-2">
                            {form.hours.map((h, i) => (
                                <li key={i} className="flex items-center gap-2">
                                    <input value={h.days} maxLength={60} onChange={(e) => setHour(i, { days: e.target.value })} placeholder={t("e.g. Saturday – Thursday")} aria-label={t("Days")} className={inputClass} />
                                    <input value={h.time} maxLength={60} onChange={(e) => setHour(i, { time: e.target.value })} placeholder={t("e.g. 8:00 – 17:00")} aria-label={t("Time")} className={`${inputClass} sm:w-48`} />
                                    <button type="button" onClick={() => set({ hours: form.hours.filter((_, j) => j !== i) })} aria-label={t("Remove")} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
                                </li>
                            ))}
                            {!form.hours.length && <li className="text-sm text-gray-500 dark:text-gray-400">{t("No office hours yet.")}</li>}
                        </ul>
                    </Card>

                    <Card title={t("Page heading (optional)")} text={t("Leave empty to use the standard heading and text.")}>
                        <label className="block">
                            <span className={labelClass}>{t("Heading")}</span>
                            <input value={form.headline} maxLength={120} onChange={(e) => set({ headline: e.target.value })} placeholder={t("We'd love to hear from you")} className={inputClass} />
                        </label>
                        <label className="mt-4 block">
                            <span className={labelClass}>{t("Text under the heading")}</span>
                            <textarea value={form.intro} maxLength={400} rows={3} onChange={(e) => set({ intro: e.target.value })} className={`${inputClass} resize-y`} />
                        </label>
                    </Card>
                </div>
            </div>

            {/* save bar */}
            <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-white/95 p-3 shadow-xl backdrop-blur dark:border-gray-800 dark:bg-gray-900/95">
                <p role="status" className={`px-2 text-sm ${message ? (message.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400") : "text-gray-500 dark:text-gray-400"}`}>
                    {message ? t(message.text) : dirty ? t("You have unsaved changes") : t("All changes saved")}
                </p>
                <div className="flex gap-2">
                    <button type="button" disabled={!dirty || busy} onClick={() => { setForm(saved); setMessage(null); }} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"><Undo2 className="h-4 w-4" /> {t("Undo")}</button>
                    <button type="button" disabled={!dirty || busy} onClick={save} className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {t("Save")}</button>
                </div>
            </div>
        </Page>
    );
};

export default ContactPageEditor;
