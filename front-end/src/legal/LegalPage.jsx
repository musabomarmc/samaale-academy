import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUp, CalendarDays, Clock, FileText, Loader2, Printer, Search, ShieldCheck, Tag, X, List } from "lucide-react";
import BrandBackdrop, { BELOW_LOGO } from "../components/BrandBackdrop.jsx";
import LegalSections from "../components/legal/LegalSections.jsx";
import { LEGAL_PAGES, formatDate, matchingSections, readingMinutes, sectionId } from "../components/legal/legal.js";
import { SITE } from "../config/site.js";
import { useT, rich } from "../i18n/online.js";

const ICONS = { terms: FileText, privacy: ShieldCheck };

// Reading progress (0–1) and whether to offer "back to top"
const useScrollState = () => {
    const [state, setState] = useState({ progress: 0, scrolled: false });
    useEffect(() => {
        let frame = null;
        const measure = () => {
            frame = null;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            setState({ progress: max > 0 ? Math.min(1, window.scrollY / max) : 0, scrolled: window.scrollY > 600 });
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            window.removeEventListener("scroll", onScroll);
            cancelAnimationFrame(frame);
        };
    }, []);
    return state;
};

/**
 * Terms of Use / Privacy Policy. The text comes from the server (admins edit it in the dashboard),
 * with a contents list that follows your reading, search, shareable section links and printing.
 */
const LegalPage = ({ slug }) => {
    const t = useT();
    const navigate = useNavigate();
    const [doc, setDoc] = useState(null);
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");
    const [active, setActive] = useState("");
    const [attempt, setAttempt] = useState(0);
    const { progress, scrolled } = useScrollState();
    const other = slug === "terms" ? "privacy" : "terms";
    const Icon = ICONS[slug];

    useEffect(() => {
        let cancelled = false;
        fetch(`/api/public/legal/${slug}`)
            .then((res) => res.json())
            .then((res) => {
                if (cancelled) return;
                if (res.success) {
                    setDoc(res.data);
                    setError("");
                } else setError(res.message || "This page could not be loaded.");
            })
            .catch(() => !cancelled && setError("Could not reach the server. Check your connection and try again."));
        return () => { cancelled = true; };
    }, [slug, attempt]);

    const items = useMemo(() => (doc ? matchingSections(doc.sections, query) : []), [doc, query]);

    // Page title, and jump to a shared section link (…#free-trial-and-plans-2) once the text has arrived
    useEffect(() => {
        if (!doc) return;
        document.title = `${t(doc.title)} · Samaale Academy`;
        if (window.location.hash) document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView();
    }, [doc, t]);

    // Highlight the section being read in the contents list
    useEffect(() => {
        if (!items.length) return;
        const elements = items.map(({ section, index }) => document.getElementById(sectionId(section.heading, index))).filter(Boolean);
        const visible = new Set();
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => (entry.isIntersecting ? visible.add(entry.target.id) : visible.delete(entry.target.id)));
            const first = elements.find((el) => visible.has(el.id));
            if (first) setActive(first.id);
        }, { rootMargin: "-15% 0px -65% 0px" });
        elements.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [items]);

    const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate("/"));

    const contents = (
        <nav aria-label={t("Contents")}>
            <ol className="space-y-0.5">
                {items.map(({ section, index }) => {
                    const id = sectionId(section.heading, index);
                    const current = id === active;
                    return (
                        <li key={id}>
                            <a href={`#${id}`} aria-current={current ? "location" : undefined}
                                className={`flex gap-2 rounded-lg border-l-2 py-1.5 pl-3 pr-2 text-sm transition ${current ? "border-blue-600 bg-blue-50 font-semibold text-blue-700" : "border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}>
                                <span className="w-5 flex-shrink-0 text-gray-400">{index + 1}.</span>
                                <span>{t(section.heading)}</span>
                            </a>
                        </li>
                    );
                })}
            </ol>
        </nav>
    );

    const search = (
        <label className="relative block">
            <span className="sr-only">{t("Search this page")}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search this page…")}
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-9 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
            {query && (
                <button type="button" onClick={() => setQuery("")} aria-label={t("Clear search")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                    <X className="h-4 w-4" />
                </button>
            )}
        </label>
    );

    return (
        <div className="relative isolate min-h-dvh print:bg-white">
            <BrandBackdrop />

            {/* Reading progress */}
            <div aria-hidden className="fixed inset-x-0 top-0 z-30 h-1 print:hidden">
                <div className="h-full origin-left bg-gradient-to-r from-blue-600 via-sky-500 to-emerald-500" style={{ transform: `scaleX(${progress})` }} />
            </div>

            <button type="button" onClick={goBack} aria-label={t("Back")}
                className="absolute right-3 top-3 sm:right-6 sm:top-5 z-20 inline-flex items-center gap-1.5 rounded-full bg-white/80 p-2 sm:px-3.5 sm:py-2 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-black/5 backdrop-blur hover:bg-white transition print:hidden">
                <ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">{t("Back")}</span>
            </button>

            <main className={`relative z-10 px-4 sm:px-6 pb-12 sm:pb-20 ${BELOW_LOGO} print:p-0`}>
                <div className="mx-auto max-w-6xl">
                    {/* Switch between the two documents */}
                    <div className="flex justify-center print:hidden">
                        <div className="inline-flex gap-1 rounded-2xl bg-white/80 p-1 shadow-sm ring-1 ring-black/5 backdrop-blur">
                            {Object.entries(LEGAL_PAGES).map(([key, page]) => {
                                const TabIcon = ICONS[key];
                                return (
                                    <Link key={key} to={page.path} aria-current={key === slug ? "page" : undefined}
                                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${key === slug ? "bg-blue-600 text-white shadow" : "text-gray-600 hover:bg-white hover:text-gray-900"}`}>
                                        <TabIcon className="h-4 w-4" /> {t(page.title)}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>

                    {error ? (
                        <div className="mx-auto mt-8 max-w-md rounded-3xl bg-white/95 p-5 sm:p-8 text-center shadow-xl ring-1 ring-black/5">
                            <p className="text-gray-700">{t(error)}</p>
                            <button type="button" onClick={() => { setError(""); setAttempt((n) => n + 1); }}
                                className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">{t("Try again")}</button>
                        </div>
                    ) : !doc ? (
                        <div className="flex justify-center py-14 sm:py-24"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>
                    ) : (
                        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[17rem_1fr] lg:gap-8">
                            {/* Contents and search */}
                            <aside className="lg:sticky lg:top-6 space-y-4 rounded-3xl bg-white/90 p-4 shadow-lg ring-1 ring-black/5 backdrop-blur print:hidden">
                                {search}
                                <details className="group lg:hidden">
                                    <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-semibold text-gray-800">
                                        <List className="h-4 w-4 text-blue-600" /> {t("Contents ({{n}})", { n: items.length })}
                                                                            </summary>
                                    <div className="mt-2">{contents}</div>
                                </details>
                                <div className="hidden lg:block">
                                    <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">{t("On this page")}</p>
                                    <div className="max-h-[55vh] overflow-y-auto">{contents}</div>
                                </div>
                                <div className="flex gap-2 border-t border-gray-100 pt-3">
                                    <button type="button" onClick={() => window.print()}
                                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                                        <Printer className="h-4 w-4" /> {t("Print or save PDF")}</button>
                                </div>
                            </aside>

                            {/* The document */}
                            <article className="rounded-3xl bg-white p-6 shadow-xl ring-1 ring-black/5 sm:p-10 print:p-0 print:shadow-none print:ring-0">
                                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-blue-600">
                                    <Icon className="h-4 w-4" /> {t("Samaale Academy")}</p>
                                <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">{t(doc.title)}</h1>
                                <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-gray-600">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1"><Tag className="h-3.5 w-3.5" /> {t("Version {{n}}", { n: doc.version })}</span>
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1"><CalendarDays className="h-3.5 w-3.5" /> {t("Last updated {{date}}", { date: formatDate(doc.publishedAt) })}</span>
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1"><Clock className="h-3.5 w-3.5" /> {t("{{n}} min read", { n: readingMinutes(doc) })}</span>
                                </div>
                                {doc.intro && <p className="mt-6 text-lg leading-relaxed text-gray-700">{t(doc.intro)}</p>}

                                <hr className="my-8 border-gray-100" />

                                {query && (
                                    <p className="mb-6 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800 print:hidden" aria-live="polite">
                                        {items.length
                                            ? t("{{length}} of {{length2}} sections mention “{{query}}”.", { length: items.length, length2: doc.sections.length, query })
                                            : t("No section mentions “{{query}}”.", { query })}{" "}
                                        <button type="button" onClick={() => setQuery("")} className="font-semibold underline">{t("Show everything")}</button>
                                    </p>
                                )}
                                <LegalSections items={items} />

                                <div className="mt-8 sm:mt-12 flex flex-col gap-4 rounded-2xl bg-gradient-to-br from-blue-50 to-emerald-50 p-6 sm:flex-row sm:items-center sm:justify-between print:hidden">
                                    <div>
                                        <p className="font-bold text-gray-900">{t("Questions about this page?")}</p>
                                        <p className="text-sm text-gray-600">{rich(t("Email <mail>{{email}}</mail> or use our contact page.", { email: SITE.email }), { mail: (x) => <a href={`mailto:${SITE.email}`} className="font-medium text-blue-700 underline">{x}</a> })}</p>
                                    </div>
                                    <Link to={LEGAL_PAGES[other].path} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-sm ring-1 ring-black/5 hover:bg-blue-50">{t("Read the {{title}}", { title: t(LEGAL_PAGES[other].title) })}
                                    </Link>
                                </div>
                            </article>
                        </div>
                    )}
                </div>
            </main>

            {scrolled && (
                <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label={t("Back to top")}
                    className="fixed bottom-6 left-6 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 transition print:hidden">
                    <ArrowUp className="h-5 w-5" />
                </button>
            )}
        </div>
    );
};

export default LegalPage;
