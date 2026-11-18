import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, CheckCircle2, Clock, Copy, Loader2, Mail, MapPin, MessageSquareText, Navigation, Phone, Send, Sparkles } from "lucide-react";
import { BsWhatsapp } from "react-icons/bs";
import { useApi } from "../context/api.context.jsx";
import { openAssistant } from "../components/assistant/AssistantWidget.jsx";
import { inputClass, labelClass } from "../online/onlineKit.jsx";
import PageBackground from "../components/PageBackground.jsx";
// The page picture: a handshake over a city. Kept as the original PNG (no recompression) for the best quality.
import handshakeBackground from "../assets/backgrounds/contact-handshake.png";
// Pexels photo (free to use, pexels.com/license)
import contactAgent from "../assets/home/contact-agent.jpg";
import { useT, languageHeaders } from "../i18n/online.js";

// The Contact page. What it shows (form, map, WhatsApp, phone, email, address, hours, AI assistant) is chosen by an
// admin in Admin → Contact page; parts that are switched off are not shown.

const TOPICS = ["Courses & enrolment", "Payments", "My account", "Technical problem", "Partnership", "Other"];
const digits = (value = "") => value.replace(/\D/g, "");

const CopyButton = ({ value }) => {
    const t = useT();
    const [done, setDone] = useState(false);
    const copy = (e) => {
        e.preventDefault();
        navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }).catch(() => {});
    };
    return (
        <button type="button" onClick={copy} aria-label={t("Copy")} title={t("Copy")}
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200">
            {done ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
        </button>
    );
};

const Channel = ({ href, Icon, tone, title, value, hint, copy, external }) => (
    <li className="group relative flex items-center gap-4 rounded-2xl border border-gray-200/80 bg-white p-4 transition hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700">
        <span className={`grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl ${tone}`}><Icon className="h-5 w-5" /></span>
        <a href={href} {...(external && { target: "_blank", rel: "noreferrer" })} className="min-w-0 flex-1 after:absolute after:inset-0">
            <span className="block text-xs font-semibold uppercase tracking-wide text-gray-400">{title}</span>
            <span className="block truncate font-bold text-gray-900 dark:text-white">{value}</span>
            {hint && <span className="block text-xs text-gray-500 dark:text-gray-400">{hint}</span>}
        </a>
        {copy && <span className="relative z-10"><CopyButton value={copy} /></span>}
        <ArrowUpRight className="h-4 w-4 flex-shrink-0 text-gray-300 transition group-hover:text-gray-500" />
    </li>
);

const MessageForm = ({ responseNote }) => {
    const t = useT();
    const { user } = useApi();
    const [form, setForm] = useState({ email: user?.email || "", topic: "", subject: "", message: "" });
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState(null);
    const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

    const send = async (e) => {
        e.preventDefault();
        if (!form.topic) return setResult({ success: false, message: t("Choose what your message is about") });
        setBusy(true);
        setResult(null);
        const subject = form.subject.trim() ? `${form.topic}: ${form.subject.trim()}` : form.topic;
        const res = await fetch("/api/contact", {
            method: "POST", credentials: "include",
            headers: { "Content-Type": "application/json", ...languageHeaders() },
            body: JSON.stringify({ email: form.email, subject, message: form.message })
        }).then((r) => r.json()).catch(() => ({ success: false, message: "Could not reach the server. Check your connection, or contact us on WhatsApp." }));
        setBusy(false);
        setResult(res);
        if (res.success) setForm((f) => ({ ...f, topic: "", subject: "", message: "" }));
    };

    if (result?.success) return (
        <div className="flex flex-col items-center gap-3 py-8 sm:py-12 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60"><CheckCircle2 className="h-8 w-8" /></span>
            <p className="text-xl font-bold text-gray-900 dark:text-white">{t("Message sent")}</p>
            <p className="max-w-sm text-sm text-gray-500 dark:text-gray-400">{t("Thank you. We will reply to {{email}}.", { email: form.email })} {responseNote && t(responseNote)}</p>
            <button type="button" onClick={() => setResult(null)} className="mt-2 text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("Send another message")}</button>
        </div>
    );

    return (
        <form onSubmit={send} className="space-y-5">
            <fieldset>
                <legend className={labelClass}>{t("What is it about?")}</legend>
                <div className="flex flex-wrap gap-2">
                    {TOPICS.map((topic) => {
                        const on = form.topic === topic;
                        return (
                            <button key={topic} type="button" aria-pressed={on} onClick={() => setForm((f) => ({ ...f, topic }))}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${on
                                    ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/25"
                                    : "border-gray-200 bg-gray-50 text-gray-700 hover:border-blue-300 hover:text-blue-700 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-300 dark:hover:border-blue-700 dark:hover:text-blue-300"}`}>
                                {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />} {t(topic)}
                            </button>
                        );
                    })}
                </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                    <span className={labelClass}>{t("Your email")}</span>
                    <span className="relative block">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input type="email" required value={form.email} onChange={set("email")} autoComplete="email" placeholder="you@example.com" className={`${inputClass} pl-10`} />
                    </span>
                </label>
                <label className="block">
                    <span className={labelClass}>{t("Subject (optional)")}</span>
                    <input maxLength={120} value={form.subject} onChange={set("subject")} placeholder={t("e.g. I cannot open my classroom")} className={inputClass} />
                </label>
            </div>
            <label className="block">
                <span className={labelClass}>{t("Message")}</span>
                <span className="relative block">
                    <MessageSquareText className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
                    <textarea required minLength={10} maxLength={5000} rows={6} value={form.message} onChange={set("message")}
                        placeholder={t("Tell us how we can help. Add your payment or application code if you have one.")} className={`${inputClass} resize-y pb-7 pl-10`} />
                    <span className="pointer-events-none absolute bottom-2.5 right-3.5 text-[11px] tabular-nums text-gray-400">{form.message.length}/5000</span>
                </span>
            </label>
            {result && !result.success && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{t(result.message)}</p>}
            <div className="flex flex-col-reverse items-center gap-3 sm:flex-row sm:justify-between">
                {responseNote ? <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400"><Clock className="h-3.5 w-3.5" /> {t(responseNote)}</p> : <span />}
                <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 sm:w-auto">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {t("Send message")}
                </button>
            </div>
        </form>
    );
};

const ContactPage = () => {
    const t = useT();
    const [page, setPage] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        fetch("/api/public/contact", { credentials: "include", headers: languageHeaders() }).then((r) => r.json())
            .then((res) => { if (!cancelled) { if (res.success) setPage(res.data); else setFailed(true); } })
            .catch(() => { if (!cancelled) setFailed(true); });
        return () => { cancelled = true; };
    }, []);

    if (!page && !failed) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    if (failed) return <p className="mx-auto my-12 sm:my-24 max-w-md rounded-2xl bg-red-50 p-6 text-center text-red-700 dark:bg-red-950/30 dark:text-red-300">{t("The contact page could not be loaded. Please try again in a moment.")}</p>;

    const show = page.show || {};
    const channels = [
        page.whatsapp && { key: "whatsapp", href: `https://wa.me/${digits(page.whatsapp)}`, external: true, Icon: BsWhatsapp, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50", title: t("WhatsApp"), value: page.whatsapp, hint: t("Fastest way to reach us"), copy: page.whatsapp },
        page.phone && { key: "phone", href: `tel:+${digits(page.phone)}`, Icon: Phone, tone: "bg-blue-50 text-blue-600 dark:bg-blue-950/50", title: t("Phone"), value: page.phone, hint: t("Call us during office hours"), copy: page.phone },
        page.email && { key: "email", href: `mailto:${page.email}`, Icon: Mail, tone: "bg-rose-50 text-rose-600 dark:bg-rose-950/50", title: t("Email"), value: page.email, hint: page.responseNote ? t(page.responseNote) : "", copy: page.email },
        page.address && { key: "address", href: page.map?.link || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(page.address)}`, external: true, Icon: MapPin, tone: "bg-amber-50 text-amber-600 dark:bg-amber-950/50", title: t("Visit us"), value: page.address, hint: t("Open in Google Maps") }
    ].filter(Boolean);
    const side = channels.length || page.hours?.length || show.assistant;
    const nothing = !show.form && !side && !page.map;

    return (
        <div className="relative isolate pb-10 sm:pb-16 [clip-path:inset(0)]">
            {/* the page's picture: a handshake over a city. Centred on the handshake; a soft white veil keeps the text easy to read */}
            <PageBackground image={handshakeBackground} position="center 42%" light="bg-white/55 sm:bg-gradient-to-r sm:from-white/70 sm:via-white/40 sm:to-white/60" />
            {/* Hero */}
            <section className="relative">
                <div className="relative mx-auto grid max-w-6xl items-center gap-8 sm:gap-12 px-4 pb-14 sm:pb-24 pt-9 sm:pt-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-8">
                    <div className="max-w-2xl lg:pl-[8%]">
                    <p className="text-sm font-semibold uppercase tracking-widest text-blue-800 dark:text-blue-300">{t("Contact us")}</p>
                    <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">{page.headline ? t(page.headline) : t("We'd love to hear from you")}</h1>
                    <p className="mt-4 text-lg text-slate-700 dark:text-blue-100/80">{page.intro ? t(page.intro) : t("Questions about a course, a payment or your account? Send us a message or reach us directly. A real person from the academy will answer.")}</p>
                    <div className="mt-7 flex flex-wrap gap-3">
                        {page.whatsapp && <a href={`https://wa.me/${digits(page.whatsapp)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-900/20 hover:bg-emerald-600"><BsWhatsapp className="h-4 w-4" /> {t("Chat on WhatsApp")}</a>}
                        {page.phone && <a href={`tel:+${digits(page.phone)}`} className="inline-flex items-center gap-2 rounded-xl bg-white/85 px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-white backdrop-blur hover:bg-white dark:bg-white/10 dark:text-white dark:ring-white/20 dark:hover:bg-white/20"><Phone className="h-4 w-4" /> {t("Call us")}</a>}
                        {show.assistant && <button type="button" onClick={() => openAssistant()} className="inline-flex items-center gap-2 rounded-xl bg-white/85 px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-white backdrop-blur hover:bg-white dark:bg-white/10 dark:text-white dark:ring-white/20 dark:hover:bg-white/20"><Sparkles className="h-4 w-4" /> {t("Ask Samaale AI")}</button>}
                    </div>
                    </div>
                    <div className="relative mx-auto hidden w-full max-w-md lg:block">
                        <div aria-hidden className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-sky-300/40 via-blue-400/20 to-indigo-400/30 blur-2xl dark:from-sky-500/15 dark:to-indigo-500/15" />
                        <div className="group relative overflow-hidden rounded-[2rem] shadow-2xl shadow-blue-950/25 ring-4 ring-white/80 dark:ring-white/10">
                            <img src={contactAgent} alt={t("A member of our team answering messages at her laptop")} fetchPriority="high" className="aspect-[4/5] w-full object-cover object-[60%_center] transition duration-[1.2s] ease-out group-hover:scale-105" />
                            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-blue-950/50 via-transparent to-transparent" />
                        </div>
                        <div className="motion-safe-anim absolute -left-10 bottom-10 flex items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur dark:bg-gray-900/95" style={{ animation: "float-y 6s ease-in-out infinite" }}>
                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60"><CheckCircle2 className="h-5 w-5" /></span>
                            <span><span className="block text-sm font-bold text-gray-900 dark:text-white">{t("Message received")}</span><span className="block text-xs text-gray-500 dark:text-gray-400">{page.responseNote ? t(page.responseNote) : t("We reply by email")}</span></span>
                        </div>
                    </div>
                </div>
            </section>

            <div className="relative mx-auto -mt-14 max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
                {nothing && (
                    <p className="rounded-3xl border border-gray-200/80 bg-white p-5 sm:p-8 text-center text-gray-600 shadow-xl dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">
                        {t("Our contact details are being updated.")} <Link to="/need-help" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("Visit the help center")}</Link>
                    </p>
                )}

                {(show.form || side) && (
                    <div className={`grid items-start gap-6 ${show.form && side ? "lg:grid-cols-[minmax(0,1fr)_22rem]" : ""}`}>
                        {show.form && (
                            <section className="relative overflow-hidden rounded-3xl border border-gray-200/80 bg-white p-6 shadow-xl shadow-gray-900/[0.05] dark:border-gray-800 dark:bg-gray-900 sm:p-8">
                                <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-500 to-sky-400" />
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t("Send us a message")}</h2>
                                <p className="mb-6 mt-1 text-sm text-gray-500 dark:text-gray-400">{t("Fill in the form and we will answer by email.")}</p>
                                <MessageForm responseNote={page.responseNote} />
                            </section>
                        )}

                        {side && (
                            <aside className="space-y-4">
                                {channels.length > 0 && (
                                    <ul className="space-y-3">
                                        {channels.map(({ key, ...c }) => <Channel key={key} {...c} />)}
                                    </ul>
                                )}
                                {page.hours?.length > 0 && (
                                    <section className="rounded-2xl border border-gray-200/80 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                                        <h3 className="flex items-center gap-2 font-bold text-gray-900 dark:text-white"><Clock className="h-4 w-4 text-blue-600" /> {t("Office hours")}</h3>
                                        <dl className="mt-3 divide-y divide-gray-100 text-sm dark:divide-gray-800">
                                            {page.hours.map((h, i) => (
                                                <div key={i} className="flex items-center justify-between gap-3 py-2">
                                                    <dt className="text-gray-600 dark:text-gray-400">{t(h.days)}</dt>
                                                    <dd className={`font-semibold ${/closed/i.test(h.time) ? "text-rose-600 dark:text-rose-400" : "text-gray-900 dark:text-white"}`}>{t(h.time)}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                        <p className="mt-2 text-xs text-gray-400">{t("Somalia time (UTC+3)")}</p>
                                    </section>
                                )}
                                {show.assistant && (
                                    <button type="button" onClick={() => openAssistant()} className="group flex w-full items-center gap-4 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-5 text-left text-white shadow-lg shadow-indigo-600/25 transition hover:-translate-y-0.5">
                                        <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25"><Sparkles className="h-5 w-5" /></span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block font-bold">{t("Ask Samaale AI")}</span>
                                            <span className="block text-sm text-indigo-100">{t("Instant answers, day and night")}</span>
                                        </span>
                                        <ArrowUpRight className="h-5 w-5 text-indigo-200 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                    </button>
                                )}
                            </aside>
                        )}
                    </div>
                )}

                {page.map && (
                    <section className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-xl shadow-gray-900/[0.05] dark:border-gray-800 dark:bg-gray-900">
                        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:px-6">
                            <span className="flex min-w-0 items-center gap-3">
                                <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/50"><MapPin className="h-5 w-5" /></span>
                                <span className="min-w-0">
                                    <span className="block font-bold text-gray-900 dark:text-white">{t("Find us")}</span>
                                    {page.address && <span className="block truncate text-sm text-gray-500 dark:text-gray-400">{page.address}</span>}
                                </span>
                            </span>
                            <a href={page.map.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200">
                                <Navigation className="h-4 w-4" /> {t("Get directions")}
                            </a>
                        </div>
                        <iframe title={t("Map: {{place}}", { place: page.address || t("Samaale Academy") })} src={page.map.embed} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                            className="block h-80 w-full border-0 sm:h-[26rem]" allowFullScreen />
                    </section>
                )}
            </div>
        </div>
    );
};

export default ContactPage;
