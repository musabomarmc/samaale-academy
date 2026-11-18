import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, ChevronDown, Clock, LifeBuoy, Loader2, Mail, MessageCircle, Search, Send, Sparkles, X } from "lucide-react";
import { BsWhatsapp } from "react-icons/bs";
import { useApi } from "../context/api.context.jsx";
import { openAssistant } from "../components/assistant/AssistantWidget.jsx";
import { whatsappLink } from "../config/site.js";
import { HELP_TOPICS, SUPPORT } from "./helpTopics.js";
import { inputClass } from "../online/onlineKit.jsx";
import PageBackground from "../components/PageBackground.jsx";
import cityBackground from "../assets/backgrounds/help-city.svg";
// Pexels photo (free to use, pexels.com/license)
import supportAgent from "../assets/home/support-agent.png";
import { useT, languageHeaders } from "../i18n/online.js";

const Question = ({ q, a, open, onToggle }) => (
    <li className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white transition dark:border-gray-800 dark:bg-gray-900">
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 px-5 py-4 text-left">
            <span className="flex-1 font-semibold text-gray-900 dark:text-white">{q}</span>
            <ChevronDown className={`h-5 w-5 flex-shrink-0 text-gray-400 transition ${open ? "rotate-180 text-blue-600" : ""}`} />
        </button>
        {open && <p className="animate-fade-in border-t border-gray-100 px-5 py-4 text-sm leading-relaxed text-gray-600 dark:border-gray-800 dark:text-gray-300">{a}</p>}
    </li>
);

// A message to the academy (saved in the admins' inbox and emailed to them)
const ContactBox = () => {
    const t = useT();
    const { user } = useApi();
    const [form, setForm] = useState({ email: user?.email || "", subject: "", message: "" });
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState(null);
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
    const send = async (e) => {
        e.preventDefault();
        setBusy(true);
        setResult(null);
        const res = await fetch("/api/contact", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json", ...languageHeaders() }, body: JSON.stringify(form) })
            .then((r) => r.json()).catch(() => ({ success: false, message: t("Could not reach the server. Please try again, or message us on WhatsApp.") }));
        setBusy(false);
        setResult(res);
        if (res.success) setForm((f) => ({ ...f, subject: "", message: "" }));
    };
    if (result?.success) return (
        <div className="flex flex-col items-center gap-3 py-5 sm:py-8 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60"><CheckCircle2 className="h-7 w-7" /></span>
            <p className="text-lg font-bold text-gray-900 dark:text-white">{t("Message sent")}</p>
            <p className="max-w-sm text-sm text-gray-500 dark:text-gray-400">{t("Thank you. We usually reply within 24 hours, to {{email}}.", { email: form.email })}</p>
            <button type="button" onClick={() => setResult(null)} className="text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("Send another message")}</button>
        </div>
    );
    return (
        <form onSubmit={send} className="space-y-3">
            <input type="email" required value={form.email} onChange={set("email")} placeholder={t("Your email")} aria-label={t("Your email")} className={inputClass} />
            <input required minLength={3} maxLength={150} value={form.subject} onChange={set("subject")} placeholder={t("What is it about?")} aria-label={t("Subject")} className={inputClass} />
            <textarea required minLength={10} maxLength={5000} rows={4} value={form.message} onChange={set("message")} placeholder={t("Tell us what happened. Add your payment or application code if you have one.")} aria-label={t("Message")} className={`${inputClass} resize-y`} />
            {result && !result.success && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{t(result.message)}</p>}
            <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {t("Send message")}</button>
        </form>
    );
};

// Need help: search the answers, browse by topic, or reach the academy (AI, WhatsApp, email, message)
const NeedHelp = () => {
    const t = useT();
    // a search can arrive from elsewhere on the site (the footer's questions): /need-help?q=…
    const [params] = useSearchParams();
    const [query, setQuery] = useState(() => (params.get("q") || "").slice(0, 100));
    const [topic, setTopic] = useState(() => (HELP_TOPICS.some((tp) => tp.id === params.get("topic")) ? params.get("topic") : "all"));
    const [open, setOpen] = useState(null);

    const results = useMemo(() => {
        const q = query.trim().toLowerCase();
        return HELP_TOPICS.flatMap((tp) => tp.faqs.map(([qq, a], i) => ({ id: `${tp.id}-${i}`, topic: tp, q: qq, a })))
            .filter((x) => (topic === "all" || x.topic.id === topic) && (!q || `${x.q} ${x.a}`.toLowerCase().includes(q)));
    }, [query, topic]);

    return (
        <div className="relative isolate [clip-path:inset(0)]">
            {/* the page's picture: a city skyline under a light sky */}
            <PageBackground image={cityBackground} position="center bottom" />
            {/* hero with search */}
            <section className="relative px-4 pb-14 sm:pb-24 pt-14 sm:px-6 sm:pt-20 lg:px-8">
                <div className="relative mx-auto grid max-w-6xl items-center gap-8 sm:gap-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
                <div className="relative text-center lg:text-left">
                    <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-blue-700 shadow-sm ring-1 ring-blue-200 backdrop-blur dark:bg-white/10 dark:text-blue-200 dark:ring-white/20"><LifeBuoy className="h-3.5 w-3.5" /> {t("Help center")}</span>
                    <h1 className="mt-4 text-3xl font-extrabold text-slate-900 sm:text-5xl dark:text-white">{t("How can we help you?")}</h1>
                    <p className="mt-3 text-slate-600 dark:text-blue-100/80">{t("Search the answers, or talk to us. We usually reply within 24 hours.")}</p>
                    <div className="relative mx-auto mt-8 max-w-xl lg:mx-0">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                        <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setOpen(null); }} placeholder={t("Search: password, payment, certificate…")} aria-label={t("Search the help center")}
                            className="w-full rounded-2xl border-0 bg-white py-4 pl-12 pr-12 text-base text-gray-900 shadow-2xl shadow-blue-900/10 outline-none ring-1 ring-blue-100 placeholder:text-gray-400 focus:ring-4 focus:ring-blue-400/40" />
                        {query && <button type="button" onClick={() => setQuery("")} aria-label={t("Clear")} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"><X className="h-4 w-4" /></button>}
                    </div>
                </div>
                    <div className="relative mx-auto hidden w-full max-w-md lg:block">
                        <div aria-hidden className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-sky-300/40 via-blue-400/20 to-indigo-400/30 blur-2xl dark:from-sky-500/15 dark:to-indigo-500/15" />
                        <div className="group relative overflow-hidden rounded-[2rem] shadow-2xl shadow-blue-950/25 ring-4 ring-white/80 dark:ring-white/10">
                            <img src={supportAgent} alt={t("A smiling member of our support team with a headset")} fetchPriority="high" className="aspect-[4/5] w-full object-cover object-[45%_70%] transition duration-[1.2s] ease-out group-hover:scale-105" />
                            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-blue-950/50 via-transparent to-transparent" />
                        </div>
                        <div className="motion-safe-anim absolute -left-10 bottom-10 flex items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur dark:bg-gray-900/95" style={{ animation: "float-y 5s ease-in-out infinite" }}>
                            <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60"><MessageCircle className="h-5 w-5" /><span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500 ring-2 ring-white dark:ring-gray-900" /></span>
                            <span><span className="block text-sm font-bold text-gray-900 dark:text-white">{t("Real people")}</span><span className="block text-xs text-gray-500 dark:text-gray-400">{t("Somali and English")}</span></span>
                        </div>
                        <div className="motion-safe-anim absolute -right-6 top-6 flex items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur dark:bg-gray-900/95" style={{ animation: "float-y 6s 0.8s ease-in-out infinite" }}>
                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950/60"><Clock className="h-5 w-5" /></span>
                            <span><span className="block text-sm font-bold text-gray-900 dark:text-white">{t("Within 24 hours")}</span><span className="block text-xs text-gray-500 dark:text-gray-400">{t("Usual reply time")}</span></span>
                        </div>
                    </div>
                </div>
            </section>

            <div className="relative mx-auto -mt-14 max-w-6xl space-y-6 sm:space-y-10 px-4 pb-10 sm:pb-16 sm:px-6 lg:px-8">
                {/* ways to reach us */}
                <div className="grid gap-3 sm:grid-cols-3">
                    <button type="button" onClick={() => openAssistant()} className="group flex items-center gap-4 rounded-2xl border border-gray-200/80 bg-white p-4 text-left shadow-lg transition hover:-translate-y-0.5 dark:border-gray-800 dark:bg-gray-900">
                        <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md"><Sparkles className="h-6 w-6" /></span>
                        <span><span className="block font-bold text-gray-900 dark:text-white">{t("Ask Samaale AI")}</span><span className="text-xs text-gray-500 dark:text-gray-400">{t("Instant answers, any time")}</span></span>
                    </button>
                    <a href={whatsappLink(t("Hello Samaale Academy! I need help with my account."))} target="_blank" rel="noreferrer noopener" className="group flex items-center gap-4 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-lg transition hover:-translate-y-0.5 dark:border-gray-800 dark:bg-gray-900">
                        <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-md"><BsWhatsapp className="h-6 w-6" /></span>
                        <span><span className="block font-bold text-gray-900 dark:text-white">{t("WhatsApp")}</span><span className="text-xs text-gray-500 dark:text-gray-400">{SUPPORT.whatsappDisplay}</span></span>
                    </a>
                    <a href={`mailto:${SUPPORT.email}`} className="group flex items-center gap-4 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-lg transition hover:-translate-y-0.5 dark:border-gray-800 dark:bg-gray-900">
                        <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-500 to-sky-600 text-white shadow-md"><Mail className="h-6 w-6" /></span>
                        <span className="min-w-0"><span className="block font-bold text-gray-900 dark:text-white">{t("Email")}</span><span className="block truncate text-xs text-gray-500 dark:text-gray-400">{SUPPORT.email}</span></span>
                    </a>
                </div>

                {/* topics */}
                {!query && (
                    <section>
                        <h2 className="mb-4 text-xl font-bold text-gray-900 dark:text-white">{t("Browse by topic")}</h2>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {HELP_TOPICS.map((tp) => (
                                <button key={tp.id} type="button" onClick={() => { setTopic(topic === tp.id ? "all" : tp.id); setOpen(null); }} aria-pressed={topic === tp.id}
                                    className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md ${topic === tp.id ? "border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/20 dark:border-blue-600 dark:bg-blue-950/30" : "border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900"}`}>
                                    <span className={`grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-gradient-to-br ${tp.tone} text-white shadow-sm`}><tp.Icon className="h-5 w-5" /></span>
                                    <span className="min-w-0">
                                        <span className="block font-semibold text-gray-900 dark:text-white">{tp.title}</span>
                                        <span className="block text-xs text-gray-500 dark:text-gray-400">{tp.text} · {t("{{n}} answers", { n: tp.faqs.length })}</span>
                                    </span>
                                </button>
                            ))}
                        </div>
                    </section>
                )}

                <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    {/* answers */}
                    <section>
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                                {query ? t("Results for \"{{q}}\"", { q: query }) : topic === "all" ? t("Frequently asked questions") : HELP_TOPICS.find((x) => x.id === topic)?.title}
                            </h2>
                            {topic !== "all" && !query && <button type="button" onClick={() => setTopic("all")} className="text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("Show all topics")}</button>}
                        </div>
                        {results.length ? (
                            <ul className="space-y-2">
                                {results.map((r) => <Question key={r.id} q={r.q} a={r.a} open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} />)}
                            </ul>
                        ) : (
                            <div className="rounded-2xl border border-dashed border-gray-300 p-5 sm:p-8 text-center dark:border-gray-700">
                                <p className="font-semibold text-gray-900 dark:text-white">{t("No answer found")}</p>
                                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t("Ask Samaale AI, or send us a message: we'll help you.")}</p>
                                <button type="button" onClick={() => openAssistant(query)} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"><Sparkles className="h-4 w-4" /> {t("Ask Samaale AI")}</button>
                            </div>
                        )}
                    </section>

                    {/* message us */}
                    <aside className="rounded-3xl border border-gray-200/80 bg-white p-5 shadow-sm lg:sticky lg:top-24 dark:border-gray-800 dark:bg-gray-900">
                        <h2 className="flex items-center gap-2 font-bold text-gray-900 dark:text-white"><MessageCircle className="h-5 w-5 text-blue-600" /> {t("Still need help?")}</h2>
                        <p className="mb-4 mt-1 flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400"><Clock className="h-3.5 w-3.5" /> {t("We usually reply within 24 hours")}</p>
                        <ContactBox />
                        <p className="mt-4 text-center text-xs text-gray-400">{t("Or see our")} <Link to="/contact" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("contact page")}</Link></p>
                    </aside>
                </div>
            </div>
        </div>
    );
};

export default NeedHelp;
