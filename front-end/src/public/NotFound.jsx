import { Link } from "react-router-dom";
import { Home, ArrowLeft, BookOpen, Tag, LifeBuoy, Mail, Compass } from "lucide-react";
import { BsWhatsapp } from "react-icons/bs";
import { SITE, whatsappLink } from "../config/site.js";
import LogoMark from "../../public/brand/logo-mark.png";
import TrailFollower from "../components/follower/TrailFollower.jsx";
import { useT, tr } from "../i18n/online.js";

// Places a lost visitor is most likely looking for
const SUGGESTIONS = [
    {
        to: "/courses",
        Icon: BookOpen,
        get title() { return tr("Browse the courses"); },
        get text() { return tr("JavaScript, React, React Native and Node.js"); }
    },
    {
        to: "/pricing",
        Icon: Tag,
        get title() { return tr("Plans and pricing"); },
        get text() { return tr("Start with a free seven-day trial"); }
    },
    {
        to: "/need-help",
        Icon: LifeBuoy,
        get title() { return tr("Help center"); },
        get text() { return tr("Answers to common questions"); }
    }
];

const NotFound = () => {
    const t = useT();

    return (
        <div className="relative min-h-dvh overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 text-white flex flex-col">
            <div aria-hidden className="absolute -top-32 -left-32 w-[32rem] h-[32rem] rounded-full bg-blue-600/25 blur-3xl" />
            <div aria-hidden className="absolute -bottom-40 -right-20 w-[36rem] h-[36rem] rounded-full bg-indigo-600/20 blur-3xl" />
            <div aria-hidden className="absolute inset-0 opacity-[0.07] bg-[linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] bg-[size:48px_48px]" />
            <TrailFollower preset="stardust" />

            <header className="relative max-w-6xl w-full mx-auto px-4 sm:px-6 py-5">
                <Link to="/" className="inline-flex items-center gap-2" aria-label={t("Samaale Academy home")}>
                    <img src={LogoMark} alt="" width="40" height="40" className="w-10 h-10 object-contain" />
                    <span className="text-lg font-extrabold">{SITE.name}</span>
                </Link>
            </header>

            <main className="relative flex-1 flex items-center px-4 sm:px-6 py-6 sm:py-10">
                <div className="max-w-3xl w-full mx-auto text-center">
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-sm text-blue-100">
                        <Compass className="h-4 w-4 text-amber-300" /> {t("Error 404")}</span>
                    <p aria-hidden className="mt-6 text-[7rem] sm:text-[10rem] font-extrabold leading-none tracking-tighter bg-gradient-to-r from-sky-300 via-blue-300 to-emerald-300 bg-clip-text text-transparent select-none">
                        404
                    </p>
                    <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight">{t("This page could not be found")}</h1>
                    <p className="mt-4 text-lg text-blue-100/80 max-w-xl mx-auto leading-relaxed">{t("The link may be out of date, or the page may have moved. Let us help you find your way back to your studies.")}</p>

                    <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                        <Link to="/" className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-white text-blue-700 font-semibold shadow-xl hover:-translate-y-0.5 transition">
                            <Home className="h-5 w-5" /> {t("Return home")}</Link>
                        <button type="button" onClick={() => window.history.back()}
                            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-white/10 border border-white/25 text-white font-semibold hover:bg-white/20 transition">
                            <ArrowLeft className="h-5 w-5" /> {t("Go back")}</button>
                    </div>

                    <ul className="mt-8 sm:mt-12 grid gap-3 sm:grid-cols-3 text-left">
                        {SUGGESTIONS.map(({ to, Icon, title, text }) => (
                            <li key={to}>
                                <Link to={to} className="group flex h-full flex-col rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-sm hover:bg-white/10 hover:border-sky-300/30 transition">
                                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400/10 text-sky-300 transition group-hover:bg-sky-400 group-hover:text-slate-900">
                                        <Icon className="h-5 w-5" />
                                    </span>
                                    <span className="mt-4 font-bold">{t(title)}</span>
                                    <span className="mt-1 text-sm text-blue-100/70">{t(text)}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>

                    <div className="mt-6 sm:mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-blue-100/70">
                        <span>{t("Still need help?")}</span>
                        <a href={whatsappLink()} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-green-400 transition">
                            <BsWhatsapp className="h-4 w-4" /> {t("WhatsApp")}</a>
                        <a href={`mailto:${SITE.email}`} className="inline-flex items-center gap-2 hover:text-white transition">
                            <Mail className="h-4 w-4" /> {SITE.email}
                        </a>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default NotFound;
