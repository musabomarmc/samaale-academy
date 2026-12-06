import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Mail, MapPin, Search } from "lucide-react";
import { FaFacebook, FaYoutube, FaLinkedin, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { SITE, whatsappLink } from "../config/site.js";
import { availableCourses } from "../offline/courses.js";
import LogoMark from "../../public/brand/logo-mark.png";
import { useT } from "../i18n/online.js";

const SOCIAL_ICONS = { facebook: FaFacebook, youtube: FaYoutube, linkedin: FaLinkedin, instagram: FaInstagram };

// Common questions: each opens its topic in the help center
const QUESTIONS = [
    ["How do I create an account?", "account"],
    ["How can I pay?", "payments"],
    ["How do live online classes work?", "online"],
    ["How do I get my certificate?", "certificates"]
];

const FooterLink = ({ to, children }) => (
    <li>
        <Link to={to} className="group inline-flex items-center gap-1.5 text-sm text-blue-100/75 transition hover:text-white">
            <span className="h-px w-0 bg-white transition-all duration-300 group-hover:w-3" />{children}
        </Link>
    </li>
);

const Column = ({ title, children }) => (
    <div>
        <h4 className="mb-4 text-sm font-bold text-white">{title}</h4>
        <ul className="space-y-2.5">{children}</ul>
    </div>
);

// The site footer: a white "questions" panel on top of the blue footer, together in one rounded card
const Footer = () => {
    const t = useT();
    const navigate = useNavigate();
    const [question, setQuestion] = useState("");
    const socials = Object.entries(SITE.social).filter(([, url]) => url);

    const ask = (e) => {
        e.preventDefault();
        navigate(question.trim() ? `/need-help?q=${encodeURIComponent(question.trim())}` : "/need-help");
    };

    return (
        <footer className="bg-slate-100 pt-8 sm:px-6 sm:pb-6 sm:pt-16 dark:bg-gray-950">
            <div className="mx-auto max-w-7xl overflow-hidden rounded-t-3xl sm:rounded-[2rem] shadow-2xl shadow-blue-950/10 ring-1 ring-black/5 dark:ring-white/10">
                {/* questions */}
                <div className="grid gap-6 sm:gap-10 bg-white px-4 py-6 sm:py-10 sm:px-12 lg:grid-cols-2 lg:gap-16 dark:bg-gray-900">
                    <div>
                        <h3 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">{t("Have a question?")}</h3>
                        <p className="mt-2 max-w-sm text-sm leading-relaxed text-gray-500 dark:text-gray-400">{t("If there is something you want to ask, search our answers or write to us. We answer every question.")}</p>
                        <form onSubmit={ask} className="mt-6 flex max-w-md items-center rounded-full border border-gray-300 bg-white p-1.5 pl-5 transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-950">
                            <Search className="h-4 w-4 flex-shrink-0 text-gray-400" />
                            <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={100} placeholder={t("Type your question")} aria-label={t("Type your question")}
                                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-white" />
                            <button type="submit" className="rounded-full bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500">{t("Search")}</button>
                        </form>
                    </div>
                    <ul className="divide-y divide-gray-100 self-center dark:divide-gray-800">
                        {QUESTIONS.map(([q, topic]) => (
                            <li key={q}>
                                <Link to={`/need-help?topic=${topic}`} className="group flex items-center justify-between gap-4 py-3.5 text-sm font-medium text-gray-800 transition hover:text-blue-600 dark:text-gray-200 dark:hover:text-sky-400">
                                    {t(q)}
                                    <ArrowRight className="h-4 w-4 flex-shrink-0 text-blue-500 transition duration-300 group-hover:translate-x-1.5" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* the blue footer */}
                <div className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-blue-700 to-indigo-800 text-blue-100">
                    <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />
                    <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] bg-[radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] bg-[size:24px_24px]" />
                    <div className="relative grid gap-6 sm:gap-10 px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8 sm:py-12 sm:grid-cols-2 sm:px-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr]">
                        <div>
                            <Link to="/" className="inline-flex items-center gap-2.5">
                                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white shadow-lg"><img src={LogoMark} alt="" width="32" height="32" className="h-8 w-8 object-contain" /></span>
                                <span className="text-lg font-extrabold text-white">{SITE.name}</span>
                            </Link>
                            <p className="mt-4 max-w-xs text-sm leading-relaxed text-blue-100/80">{t(SITE.tagline)}</p>
                            <p className="mt-3 text-sm font-semibold text-emerald-300">{t("Rooted in Somalia, Ready for the World.")}</p>
                        </div>

                        <Column title={t("Courses")}>
                            {availableCourses.slice(0, 5).map((course) => <FooterLink key={course.id} to={course.courseLink}>{t(course.courseName)}</FooterLink>)}
                            <FooterLink to="/courses">{t("All courses")}</FooterLink>
                            <FooterLink to="/online/courses">{t("Live online courses")}</FooterLink>
                        </Column>

                        <Column title={t("Academy")}>
                            <FooterLink to="/about">{t("About us")}</FooterLink>
                            <FooterLink to="/instructors">{t("Instructors")}</FooterLink>
                            <FooterLink to="/pricing">{t("Pricing")}</FooterLink>
                            <FooterLink to="/verify">{t("Verify a certificate")}</FooterLink>
                        </Column>

                        <Column title={t("Support")}>
                            <FooterLink to="/app">{t("Get the app")}</FooterLink>
                            <FooterLink to="/need-help">{t("Help center")}</FooterLink>
                            <FooterLink to="/contact">{t("Contact us")}</FooterLink>
                            <FooterLink to="/privacy-policy">{t("Privacy policy")}</FooterLink>
                            <FooterLink to="/terms-of-use">{t("Terms of use")}</FooterLink>
                        </Column>

                        <div>
                            <h4 className="mb-4 text-sm font-bold text-white">{t("Contact info")}</h4>
                            <ul className="space-y-2.5 text-sm text-blue-100/80">
                                <li><a href={`mailto:${SITE.email}`} className="flex items-center gap-2 break-all transition hover:text-white"><Mail className="h-4 w-4 flex-shrink-0" /> {SITE.email}</a></li>
                                <li className="flex items-center gap-2"><MapPin className="h-4 w-4 flex-shrink-0" /> {t(SITE.location)}</li>
                            </ul>
                            <div className="mt-5 flex gap-2.5">
                                <a href={whatsappLink()} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 ring-1 ring-white/25 transition hover:-translate-y-0.5 hover:bg-white hover:text-green-600"><FaWhatsapp className="h-4 w-4" /></a>
                                <a href={`mailto:${SITE.email}`} aria-label={t("Email")} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 ring-1 ring-white/25 transition hover:-translate-y-0.5 hover:bg-white hover:text-blue-700"><Mail className="h-4 w-4" /></a>
                                {socials.map(([network, url]) => {
                                    const Icon = SOCIAL_ICONS[network];
                                    return (
                                        <a key={network} href={url} target="_blank" rel="noreferrer" aria-label={network} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 ring-1 ring-white/25 transition hover:-translate-y-0.5 hover:bg-white hover:text-blue-700"><Icon className="h-4 w-4" /></a>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                    <div className="relative mx-6 border-t border-white/15 py-5 text-center text-xs text-blue-100/70 sm:mx-12">
                        © {new Date().getFullYear()} {SITE.name}. {t("All rights reserved.")}
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
