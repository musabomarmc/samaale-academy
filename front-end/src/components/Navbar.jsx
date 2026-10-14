import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import {
    BookOpen, ChevronDown, Code2, Palette, Briefcase, Menu, X, Sun, Moon, LayoutDashboard,
    GraduationCap, User, Settings, LogOut, ShieldCheck, Crown, Wallet, Scale, Bell, Megaphone
} from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { useTheme } from "../context/theme.context.jsx";
import { dashboardPath, displayName, roleLabel } from "../utils/roles.js";
import Avatar from "./Avatar.jsx";
import NotificationBell from "./NotificationBell.jsx";
import LanguageToggle from "./LanguageToggle.jsx";
import LogoMark from "../../public/brand/logo-mark.png";
import { onlineSections } from "../pages/online/onlineSections.js";
import { offlineSections } from "../pages/offline/offlineSections.js";
import { useT, tr } from "../i18n/online.js";

const COURSE_LINKS = [
    {
        to: "/courses",
        get label() { return tr("All courses"); },
        Icon: BookOpen
    },
    {
        to: "/courses/programming",
        get label() { return tr("Programming"); },
        Icon: Code2
    },
    {
        to: "/courses/design",
        get label() { return tr("Web design"); },
        Icon: Palette
    },
    {
        to: "/courses/business",
        get label() { return tr("Business"); },
        Icon: Briefcase
    }
];

const MAIN_LINKS = [
    {
        to: "/instructors",
        get label() { return tr("Instructors"); }
    },
    {
        to: "/pricing",
        get label() { return tr("Pricing"); }
    },
    {
        to: "/about",
        get label() { return tr("About"); }
    }
];

// Closes a popover on outside click or Escape
const useDismiss = (open, close) => {
    const ref = useRef(null);
    useEffect(() => {
        if (!open) return;
        const onClick = (e) => ref.current && !ref.current.contains(e.target) && close();
        const onKey = (e) => e.key === "Escape" && close();
        document.addEventListener("mousedown", onClick);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onClick);
            document.removeEventListener("keydown", onKey);
        };
    }, [open, close]);
    return ref;
};

const linkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
        isActive
            ? "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60"
            : "text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/60"
    }`;

const menuItemClass = "flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors";

const Navbar = () => {
    const t = useT();
    const { user, Logout } = useApi();
    const { resolvedTheme: theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const [mobileOpen, setMobileOpen] = useState(false);
    const [coursesOpen, setCoursesOpen] = useState(false);
    const [onlineOpen, setOnlineOpen] = useState(false);
    const [offlineOpen, setOfflineOpen] = useState(false);
    const [userOpen, setUserOpen] = useState(false);
    const [lastPath, setLastPath] = useState(pathname);

    // Close every menu when the page changes
    if (pathname !== lastPath) {
        setLastPath(pathname);
        setMobileOpen(false);
        setCoursesOpen(false);
        setOnlineOpen(false);
        setOfflineOpen(false);
        setUserOpen(false);
    }

    const coursesRef = useDismiss(coursesOpen, () => setCoursesOpen(false));
    const onlineRef = useDismiss(onlineOpen, () => setOnlineOpen(false));
    // The Online program's sections for this visitor's role (see pages/online/onlineSections.js)
    const online = onlineSections(user);
    // Self-paced courses for teachers and admins (see pages/offline/offlineSections.js)
    const offline = offlineSections(user);
    const offlineRef = useDismiss(offlineOpen, () => setOfflineOpen(false));
    const userRef = useDismiss(userOpen, () => setUserOpen(false));

    const signOut = () => {
        Logout();
        navigate("/");
    };

    const coursesActive = pathname.startsWith("/courses");

    return (
        <header className="sticky top-0 z-50 bg-white/85 dark:bg-gray-950/85 backdrop-blur-xl border-b border-gray-200/70 dark:border-gray-800/70">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <Link to="/" className="group flex items-center gap-2" aria-label={t("Samaale Academy home")}>
                        <img src={LogoMark} alt="" width="44" height="44" className="w-11 h-11 object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-105" />
                        <span className="flex flex-col leading-none">
                            <span className="text-lg font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">Samaale</span>
                            <span className="text-[10px] font-bold tracking-widest text-gray-500 dark:text-gray-400 uppercase mt-0.5">Academy</span>
                        </span>
                    </Link>

                    {/* Desktop navigation */}
                    <nav aria-label={t("Main")} className="hidden lg:flex items-center gap-1">
                        <NavLink to="/" end className={linkClass}>{t("Home")}</NavLink>

                        <div ref={coursesRef} className="relative">
                            <button
                                type="button"
                                aria-expanded={coursesOpen}
                                onClick={() => setCoursesOpen(!coursesOpen)}
                                className={`${linkClass({ isActive: coursesActive || coursesOpen })} inline-flex items-center gap-1.5`}
                            >{t("Courses")} <ChevronDown className={`h-3.5 w-3.5 transition-transform ${coursesOpen ? "rotate-180" : ""}`} />
                            </button>
                            {coursesOpen && (
                                <div className="absolute left-0 top-full mt-2 w-56 p-1.5 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 animate-fade-in">
                                    {COURSE_LINKS.map(({ to, label, Icon }) => (
                                        <Link key={to} to={to} className={menuItemClass}>
                                            <span className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"><Icon className="h-3.5 w-3.5" /></span>
                                            {t(label)}
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        {online.length > 0 && (
                        <div ref={onlineRef} className="relative">
                            <button
                                type="button"
                                aria-expanded={onlineOpen}
                                onClick={() => setOnlineOpen(!onlineOpen)}
                                className={`${linkClass({ isActive: pathname.startsWith("/online") || onlineOpen })} inline-flex items-center gap-1.5`}
                            >{t("Online")} <ChevronDown className={`h-3.5 w-3.5 transition-transform ${onlineOpen ? "rotate-180" : ""}`} />
                            </button>
                            {onlineOpen && (
                                <div className="absolute left-0 top-full mt-2 w-64 p-1.5 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 animate-fade-in">
                                    {online.map(({ key, to, label, Icon, part }) => (
                                        <Link key={key} to={to} className={menuItemClass}>
                                            <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"><Icon className="h-3.5 w-3.5" /></span>
                                            <span className="flex-1">{t(label)}</span>
                                            {part && <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] font-semibold text-gray-500 dark:text-gray-400">{t("Soon")}</span>}
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                        )}

                        {offline.length > 0 && (
                            <div ref={offlineRef} className="relative">
                                <button
                                    type="button"
                                    aria-expanded={offlineOpen}
                                    onClick={() => setOfflineOpen(!offlineOpen)}
                                    className={`${linkClass({ isActive: pathname.startsWith("/offline") || offlineOpen })} inline-flex items-center gap-1.5`}
                                >{t("Offline")} <ChevronDown className={`h-3.5 w-3.5 transition-transform ${offlineOpen ? "rotate-180" : ""}`} />
                                </button>
                                {offlineOpen && (
                                    <div className="absolute left-0 top-full mt-2 w-64 p-1.5 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 animate-fade-in">
                                        {offline.map(({ key, to, label, Icon }) => (
                                            <Link key={key} to={to} className={menuItemClass}>
                                                <span className="p-1.5 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400"><Icon className="h-3.5 w-3.5" /></span>
                                                <span className="flex-1">{t(label)}</span>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {user?.role === "admin" && <NavLink to="/admin/ads" className={linkClass}>{t("Advertising")}</NavLink>}
                        {MAIN_LINKS.map(({ to, label }) => <NavLink key={to} to={to} className={linkClass}>{t(label)}</NavLink>)}
                    </nav>

                    {/* Right side */}
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <LanguageToggle className="hidden sm:inline-flex" />
                        <button
                            type="button"
                            onClick={toggleTheme}
                            aria-label={theme === "dark" ? t("Switch to light mode") : t("Switch to dark mode")}
                            className="p-2.5 rounded-xl text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                        >
                            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                        </button>

                        {user ? (
                            <>
                                <NotificationBell />
                                <Link to={dashboardPath(user)}
                                    className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition">
                                    <LayoutDashboard className="h-4 w-4" /> {t("Dashboard")}</Link>
                                <div ref={userRef} className="relative">
                                    <button
                                        type="button"
                                        aria-expanded={userOpen}
                                        aria-label={t("Account menu")}
                                        onClick={() => setUserOpen(!userOpen)}
                                        className="flex items-center gap-1 p-0.5 rounded-full hover:ring-4 hover:ring-blue-100 dark:hover:ring-blue-900/50 transition"
                                    >
                                        <Avatar user={user} size="sm" />
                                    </button>
                                    {userOpen && (
                                        <div className="absolute right-0 top-full mt-2 w-64 p-1.5 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 animate-fade-in">
                                            <div className="flex items-center gap-3 px-3 py-3 border-b border-gray-100 dark:border-gray-800 mb-1">
                                                <Avatar user={user} size="md" />
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{displayName(user)}</p>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">{roleLabel(user)}</p>
                                                </div>
                                            </div>
                                            <Link to={dashboardPath(user)} className={menuItemClass}><LayoutDashboard className="h-4 w-4" /> {t("Dashboard")}</Link>
                                            <Link to="/my-courses" className={menuItemClass}><GraduationCap className="h-4 w-4" /> {t("My learning")}</Link>
                                            {!["teacher", "admin"].includes(user.role) && (
                                                <Link to="/my-plan" className={menuItemClass}><Crown className="h-4 w-4" /> {t("My plan")}</Link>
                                            )}
                                            {user.role === "admin" && (
                                                <>
                                                    <Link to="/admin/approvals" className={menuItemClass}><ShieldCheck className="h-4 w-4" /> {t("Approvals")}</Link>
                                                    <Link to="/admin/payments" className={menuItemClass}><Wallet className="h-4 w-4" /> {t("Payments")}</Link>
                                                    <Link to="/admin/legal" className={menuItemClass}><Scale className="h-4 w-4" /> {t("Legal pages")}</Link>
                                                    <Link to="/admin/ads" className={menuItemClass}><Megaphone className="h-4 w-4" /> {t("Advertising")}</Link>
                                                </>
                                            )}
                                            <Link to="/notifications" className={menuItemClass}><Bell className="h-4 w-4" /> {t("Notifications")}</Link>
                                            <Link to="/profile" className={menuItemClass}><User className="h-4 w-4" /> {t("Profile")}</Link>
                                            <Link to="/settings" className={menuItemClass}><Settings className="h-4 w-4" /> {t("Settings")}</Link>
                                            <div className="border-t border-gray-100 dark:border-gray-800 my-1" />
                                            <button type="button" onClick={signOut} className={`${menuItemClass} w-full text-red-600 dark:text-red-400`}>
                                                <LogOut className="h-4 w-4" /> {t("Sign out")}</button>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <>
                                <Link to="/sign-in" className="hidden sm:inline-flex px-3.5 py-2 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition">{t("Sign in")}</Link>
                                <Link to="/sign-up" className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-500/20 transition">{t("Get started")}</Link>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={() => setMobileOpen(!mobileOpen)}
                            aria-expanded={mobileOpen}
                            aria-label={t("Toggle menu")}
                            className="lg:hidden p-2.5 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                        >
                            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </button>
                    </div>
                </div>

                {/* Mobile navigation */}
                {mobileOpen && (
                    <nav aria-label={t("Mobile")} className="lg:hidden pb-4 pt-2 border-t border-gray-100 dark:border-gray-800 space-y-1 animate-fade-in">
                        <NavLink to="/" end className={(s) => `block ${linkClass(s)}`}>{t("Home")}</NavLink>
                        {COURSE_LINKS.map(({ to, label }) => (
                            <NavLink key={to} to={to} end className={(s) => `block ${linkClass(s)}`}>{t(label)}</NavLink>
                        ))}
                        <div className="flex items-center justify-between px-3.5 py-2 sm:hidden">
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{t("Language")}</span>
                            <LanguageToggle />
                        </div>
                        {online.length > 0 && <p className="px-3.5 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-400">{t("Online")}</p>}
                        {online.map(({ key, to, label, part }) => (
                            <NavLink key={key} to={to} className={(s) => `flex items-center justify-between ${linkClass(s)}`}>
                                {t(label)}
                                {part && <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] font-semibold text-gray-500">{t("Soon")}</span>}
                            </NavLink>
                        ))}
                        {offline.length > 0 && <p className="px-3.5 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-400">{t("Offline")}</p>}
                        {offline.map(({ key, to, label }) => (
                            <NavLink key={key} to={to} end className={(s) => `block ${linkClass(s)}`}>{t(label)}</NavLink>
                        ))}
                        {user?.role === "admin" && <NavLink to="/admin/ads" className={(s) => `block ${linkClass(s)}`}>{t("Advertising")}</NavLink>}
                        <div className="border-t border-gray-100 dark:border-gray-800 my-2" />
                        {MAIN_LINKS.map(({ to, label }) => (
                            <NavLink key={to} to={to} className={(s) => `block ${linkClass(s)}`}>{t(label)}</NavLink>
                        ))}
                        {user ? (
                            <NavLink to={dashboardPath(user)} className={(s) => `block ${linkClass(s)}`}>{t("Dashboard")}</NavLink>
                        ) : (
                            <Link to="/sign-in" className="block px-3.5 py-2 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800">{t("Sign in")}</Link>
                        )}
                    </nav>
                )}
            </div>
        </header>
    );
};

export default Navbar;