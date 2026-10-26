import { Link } from "react-router-dom";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { FaFacebook, FaYoutube, FaLinkedin, FaInstagram } from "react-icons/fa";
import { SITE, whatsappLink } from "../config/site.js";
import { availableCourses } from "../pages/offline/courses.js";
import LogoMark from "../../public/brand/logo-mark.png";
import { useT } from "../i18n/online.js";

const SOCIAL_ICONS = { facebook: FaFacebook, youtube: FaYoutube, linkedin: FaLinkedin, instagram: FaInstagram };

const FooterLink = ({ to, children }) => (
    <li>
        <Link to={to} className="text-sm text-gray-400 hover:text-white transition-colors">{children}</Link>
    </li>
);

const Footer = () => {
    const t = useT();
    const socials = Object.entries(SITE.social).filter(([, url]) => url);

    return (
        <footer className="bg-gray-950 text-gray-300 border-t border-gray-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
                <div className="lg:col-span-2">
                    <Link to="/" className="inline-flex items-center gap-2.5">
                        <img src={LogoMark} alt="" width="44" height="44" className="w-11 h-11 object-contain" />
                        <span className="text-lg font-extrabold text-white">{SITE.name}</span>
                    </Link>
                    <p className="text-sm text-gray-400 mt-4 max-w-sm leading-relaxed">{t(SITE.tagline)}</p>
                    <p className="mt-3 text-sm font-semibold text-emerald-400">{t("Rooted in Somalia, Ready for the World.")}</p>
                    {socials.length > 0 && (
                        <div className="flex gap-3 mt-5">
                            {socials.map(([network, url]) => {
                                const Icon = SOCIAL_ICONS[network];
                                return (
                                    <a key={network} href={url} target="_blank" rel="noreferrer" aria-label={network}
                                        className="p-2 rounded-lg bg-gray-900 text-gray-400 hover:text-white hover:bg-gray-800 transition">
                                        <Icon className="h-4 w-4" />
                                    </a>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div>
                    <h4 className="text-sm font-semibold text-white mb-4">{t("Courses")}</h4>
                    <ul className="space-y-2.5">
                        {availableCourses.map((course) => <FooterLink key={course.id} to={course.courseLink}>{t(course.courseName)}</FooterLink>)}
                        <FooterLink to="/courses">{t("All courses")}</FooterLink>
                    </ul>
                </div>

                <div>
                    <h4 className="text-sm font-semibold text-white mb-4">{t("Academy")}</h4>
                    <ul className="space-y-2.5">
                        <FooterLink to="/about">{t("About us")}</FooterLink>
                        <FooterLink to="/instructors">{t("Instructors")}</FooterLink>
                        <FooterLink to="/pricing">{t("Pricing")}</FooterLink>
                        <FooterLink to="/need-help">{t("Help center")}</FooterLink>
                    </ul>
                </div>

                <div>
                    <h4 className="text-sm font-semibold text-white mb-4">{t("Get in touch")}</h4>
                    <ul className="space-y-3 text-sm">
                        <li>
                            <a href={whatsappLink()} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 text-gray-400 hover:text-green-400 transition">
                                <MessageCircle className="h-4 w-4" /> {t("WhatsApp")}</a>
                        </li>
                        <li>
                            <a href={`mailto:${SITE.email}`} className="flex items-center gap-2.5 text-gray-400 hover:text-white transition break-all">
                                <Mail className="h-4 w-4 flex-shrink-0" /> {SITE.email}
                            </a>
                        </li>
                        <li className="flex items-center gap-2.5 text-gray-400">
                            <MapPin className="h-4 w-4 flex-shrink-0" /> {SITE.location}
                        </li>
                    </ul>
                </div>
            </div>

            <div className="border-t border-gray-800/80">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row gap-3 justify-between text-xs text-gray-500">
                    <span>© {new Date().getFullYear()} {SITE.name}. {t("All rights reserved.")}</span>
                    <div className="flex gap-5">
                        <Link to="/privacy-policy" className="hover:text-gray-300">{t("Privacy policy")}</Link>
                        <Link to="/terms-of-use" className="hover:text-gray-300">{t("Terms of use")}</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
