import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import {
    BookOpen, ChevronDown, Code2, Palette, Briefcase, Menu, X, Sun, Moon, LayoutDashboard, BarChart3,
    GraduationCap, User, Settings, LogOut, ShieldCheck, Crown, Wallet, Scale, Bell, Megaphone,
    Home, Users, Tag, Info, Globe, Wifi, School, ChevronRight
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
    { to: "/courses", get label() { return tr("All courses"); }, Icon: BookOpen },
    { to: "/courses/programming", get label() { return tr("Programming"); }, Icon: Code2 },
    { to: "/courses/design", get label() { return tr("Web design"); }, Icon: Palette },
    { to: "/courses/business", get label() { return tr("Business"); }, Icon: Briefcase }
];

const MAIN_LINKS = [
    { to: "/instructors", get label() { return tr("Instructors"); }, Icon: Users },
    { to: "/pricing", get label() { return tr("Pricing"); }, Icon: Tag },
    { to: "/about", get label() { return tr("About"); }, Icon: Info }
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
    `px-3 xl:px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
        isActive
            ? "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60"
            : "text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/60"
    }`;

const menuItemClass =
    "flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors";

const TONES = {
    blue: "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400",
    emerald: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
    violet: "bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400",
    gray: "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300",
    red: "bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400"
};

const SoonBadge = ({ children }) => (
    <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] font-semibold text-gray-500 dark:text-gray-400">
        {children}
    </span>
);

/* ---------- Mobile building blocks ---------- */

// A single tappable row with an icon chip
const MobileRow = ({ to, label, Icon, tone = "gray", badge, end = false }) => (
    <NavLink
        to={to}
        end={end}
        className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors active:scale-[0.99] ${
                isActive
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                    : "text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800/70"
            }`
        }
    >
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${TONES[tone]}`}>
            <Icon className="h-[18px] w-[18px]" />
        </span>
        <span className="flex-1 truncate">{label}</span>
        {badge}
    </NavLink>
);

// Collapsible group (Courses / Online / Offline)
const MobileGroup = ({ id, openId, setOpenId, title, Icon, tone, active, children }) => {
    const open = openId === id;
    return (
        <div className={`rounded-2xl border transition-colors ${open ? "border-gray-200 bg-gray-50/70 dark:border-gray-800 dark:bg-gray-900/60" : "border-transparent"}`}>
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors ${
                    active ? "text-blue-700 dark:text-blue-300" : "text-gray-700 dark:text-gray-200"
                } ${open ? "" : "hover:bg-gray-100 dark:hover:bg-gray-800/70"}`}
            >
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${TONES[tone]}`}>
                    <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="flex-1 text-left">{title}</span>
                <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
            </button>
            <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden">
                    <div className="space-y-0.5 px-1.5 pb-1.5">{children}</div>
                </div>
            </div>
        </div>
    );
};

const SectionLabel = ({ children }) => (
    <p className="px-3 pb-1.5 pt-5 text-xs font-semibold text-gray-400 dark:text-gray-500">{children}</p>
);

const Navbar = () => {
    const t = useT();
    const { user, Logout } = useApi();
    const { resolvedTheme: theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const [mobileOpen, setMobileOpen] = useState(false);
    const [mobileGroup, setMobileGroup] = useState(null);
    const [coursesOpen, setCoursesOpen] = useState(false);
    const [onlineOpen, setOnlineOpen] = useState(false);
    const [offlineOpen, setOfflineOpen] = useState(false);
    const [userOpen, setUserOpen] = useState(false);
    const [lastPath, setLastPath] = useState(pathname);
    const [scrolled, setScrolled] = useState(false);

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

    // Subtle shadow once the page is scrolled
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 4);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    // Lock page scroll + close on Escape while the mobile drawer is open
    useEffect(() => {
        if (!mobileOpen) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = (e) => e.key === "Escape" && setMobileOpen(false);
        document.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = prev;
            document.removeEventListener("keydown", onKey);
        };
    }, [mobileOpen]);

    // Close the drawer if the screen grows to desktop size
    useEffect(() => {
        const mq = window.matchMedia("(min-width: 1024px)");
        const onChange = (e) => e.matches && setMobileOpen(false);
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
    }, []);

    const openMobile = () => {
        // Expand the group that contains the current page
        if (pathname.startsWith("/courses")) setMobileGroup("courses");
        else if (pathname.startsWith("/online")) setMobileGroup("online");
        else if (pathname.startsWith("/offline")) setMobileGroup("offline");
        else setMobileGroup(null);
        setMobileOpen(true);
    };

    const signOut = () => {
        setMobileOpen(false);
        Logout();
        navigate("/");
    };

    const coursesActive = pathname.startsWith("/courses");
    const isAdmin = user?.role === "admin";
    const showPlan = user && !["teacher", "admin"].includes(user.role);

    return (
        <>
            <header
                className={`sticky top-0 z-50 border-b border-gray-200/70 dark:border-gray-800/70 bg-white/85 dark:bg-gray-950/85 backdrop-blur-xl transition-shadow duration-300 ${
                    scrolled ? "shadow-[0_8px_24px_-12px_rgba(15,23,42,0.18)]" : ""
                }`}
            >
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
                        <Link to="/" className="group flex items-center gap-2 shrink-0" aria-label={t("Samaale Academy home")}>
                            <img src={LogoMark} alt="" width="44" height="44" className="w-9 h-9 sm:w-11 sm:h-11 object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-105" />
                            <span className="flex flex-col leading-none">
                                <span className="text-base sm:text-lg font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">Samaale</span>
                                <span className="text-[10px] font-bold tracking-widest text-gray-500 dark:text-gray-400 uppercase mt-0.5">Academy</span>
                            </span>
                        </Link>

                        {/* Desktop navigation */}
                        <nav aria-label={t("Main")} className="hidden lg:flex items-center gap-0.5 xl:gap-1">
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
                                                <span className={`p-1.5 rounded-lg ${TONES.blue}`}><Icon className="h-3.5 w-3.5" /></span>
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
                                                    <span className={`p-1.5 rounded-lg ${TONES.emerald}`}><Icon className="h-3.5 w-3.5" /></span>
                                                    <span className="flex-1">{t(label)}</span>
                                                    {part && <SoonBadge>{t("Soon")}</SoonBadge>}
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
                                                    <span className={`p-1.5 rounded-lg ${TONES.violet}`}><Icon className="h-3.5 w-3.5" /></span>
                                                    <span className="flex-1">{t(label)}</span>
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {isAdmin && <NavLink to="/admin/ads" className={linkClass}>{t("Advertising")}</NavLink>}
                            {MAIN_LINKS.map(({ to, label }) => <NavLink key={to} to={to} className={linkClass}>{t(label)}</NavLink>)}
                        </nav>

                        {/* Right side */}
                        <div className="flex items-center gap-1 sm:gap-2">
                            <LanguageToggle className="hidden sm:inline-flex" />
                            <button
                                type="button"
                                onClick={toggleTheme}
                                aria-label={theme === "dark" ? t("Switch to light mode") : t("Switch to dark mode")}
                                className="hidden sm:inline-flex p-2.5 rounded-xl text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                            >
                                {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                            </button>

                            {user ? (
                                <>
                                    <NotificationBell />
                                    <Link to={dashboardPath(user)}
                                        className="hidden xl:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition">
                                        <LayoutDashboard className="h-4 w-4" /> {t("Dashboard")}</Link>

                                    {/* Desktop account menu (mobile uses the drawer) */}
                                    <div ref={userRef} className="relative hidden lg:block">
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
                                                {showPlan && <Link to="/my-plan" className={menuItemClass}><Crown className="h-4 w-4" /> {t("My plan")}</Link>}
                                                {isAdmin && (
                                                    <>
                                                        <Link to="/admin/users" className={menuItemClass}><Users className="h-4 w-4" /> {t("Manage users")}</Link>
                                                        <Link to="/admin/approvals" className={menuItemClass}><ShieldCheck className="h-4 w-4" /> {t("Approvals")}</Link>
                                                        <Link to="/admin/payments" className={menuItemClass}><Wallet className="h-4 w-4" /> {t("Payments")}</Link>
                                                        <Link to="/admin/finance" className={menuItemClass}><BarChart3 className="h-4 w-4" /> {t("Finance report")}</Link>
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
                                    <Link to="/sign-up" className="px-3.5 sm:px-4 py-2 rounded-xl text-[13px] sm:text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-500/20 transition whitespace-nowrap">{t("Get started")}</Link>
                                </>
                            )}

                            <button
                                type="button"
                                onClick={openMobile}
                                aria-expanded={mobileOpen}
                                aria-controls="mobile-drawer"
                                aria-label={t("Toggle menu")}
                                className="lg:hidden grid h-10 w-10 place-items-center rounded-xl text-gray-700 dark:text-gray-200 bg-gray-100/80 dark:bg-gray-800/70 hover:bg-gray-200/80 dark:hover:bg-gray-800 active:scale-95 transition"
                            >
                                <Menu className="h-5 w-5" />
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Mobile drawer — rendered outside <header> so backdrop-blur doesn't trap its fixed positioning */}
            <div
                className={`fixed inset-0 z-[60] lg:hidden ${
                    mobileOpen ? "visible" : "invisible pointer-events-none [transition:visibility_0s_linear_0.3s]"
                }`}
            >
                <div
                    onClick={() => setMobileOpen(false)}
                    className={`absolute inset-0 bg-gray-950/50 backdrop-blur-sm transition-opacity duration-300 ${mobileOpen ? "opacity-100" : "opacity-0"}`}
                />

                <aside
                    id="mobile-drawer"
                    role="dialog"
                    aria-modal="true"
                    aria-label={t("Mobile")}
                    className={`absolute right-0 top-0 flex h-dvh w-[88%] max-w-sm flex-col bg-white dark:bg-gray-950 shadow-2xl border-l border-gray-200 dark:border-gray-800 transition-transform duration-300 ease-out ${
                        mobileOpen ? "translate-x-0" : "translate-x-full"
                    }`}
                >
                    {/* Drawer header */}
                    <div className="flex h-14 shrink-0 items-center justify-between px-4 border-b border-gray-100 dark:border-gray-800">
                        <Link to="/" className="flex items-center gap-2" aria-label={t("Samaale Academy home")}>
                            <img src={LogoMark} alt="" width="36" height="36" className="h-9 w-9 object-contain" />
                            <span className="text-base font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">Samaale Academy</span>
                        </Link>
                        <button
                            type="button"
                            onClick={() => setMobileOpen(false)}
                            aria-label={t("Toggle menu")}
                            className="grid h-10 w-10 place-items-center rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 active:scale-95 transition"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Scrollable body */}
                    <div className="flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-4">
                        {/* Account card / auth buttons */}
                        {user ? (
                            <Link
                                to={dashboardPath(user)}
                                className="group flex items-center gap-3 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-3.5 text-white shadow-lg shadow-blue-500/20 active:scale-[0.99] transition"
                            >
                                <Avatar user={user} size="md" />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold">{displayName(user)}</p>
                                    <p className="truncate text-xs text-blue-100">{roleLabel(user)}</p>
                                </div>
                                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">
                                    {t("Dashboard")} <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                                </span>
                            </Link>
                        ) : (
                            <div className="grid grid-cols-2 gap-2">
                                <Link to="/sign-in" className="rounded-xl border border-gray-200 dark:border-gray-800 px-4 py-2.5 text-center text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-900 transition">{t("Sign in")}</Link>
                                <Link to="/sign-up" className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-center text-sm font-semibold text-white shadow-md shadow-blue-500/20 transition">{t("Get started")}</Link>
                            </div>
                        )}

                        {/* Explore */}
                        <SectionLabel>{t("Explore")}</SectionLabel>
                        <div className="space-y-1">
                            <MobileRow to="/" end label={t("Home")} Icon={Home} tone="blue" />

                            <MobileGroup id="courses" openId={mobileGroup} setOpenId={setMobileGroup} title={t("Courses")} Icon={BookOpen} tone="blue" active={coursesActive}>
                                {COURSE_LINKS.map(({ to, label, Icon }) => (
                                    <MobileRow key={to} to={to} end label={t(label)} Icon={Icon} tone="blue" />
                                ))}
                            </MobileGroup>

                            {online.length > 0 && (
                                <MobileGroup id="online" openId={mobileGroup} setOpenId={setMobileGroup} title={t("Online")} Icon={Wifi} tone="emerald" active={pathname.startsWith("/online")}>
                                    {online.map(({ key, to, label, Icon, part }) => (
                                        <MobileRow
                                            key={key}
                                            to={to}
                                            label={t(label)}
                                            Icon={Icon || Globe}
                                            tone="emerald"
                                            badge={part && <SoonBadge>{t("Soon")}</SoonBadge>}
                                        />
                                    ))}
                                </MobileGroup>
                            )}

                            {offline.length > 0 && (
                                <MobileGroup id="offline" openId={mobileGroup} setOpenId={setMobileGroup} title={t("Offline")} Icon={School} tone="violet" active={pathname.startsWith("/offline")}>
                                    {offline.map(({ key, to, label, Icon }) => (
                                        <MobileRow key={key} to={to} end label={t(label)} Icon={Icon || School} tone="violet" />
                                    ))}
                                </MobileGroup>
                            )}

                            {MAIN_LINKS.map(({ to, label, Icon }) => (
                                <MobileRow key={to} to={to} label={t(label)} Icon={Icon} />
                            ))}
                        </div>

                        {/* Admin */}
                        {isAdmin && (
                            <>
                                <SectionLabel>{t("Admin")}</SectionLabel>
                                <div className="space-y-1">
                                    <MobileRow to="/admin/users" label={t("Manage users")} Icon={Users} />
                                    <MobileRow to="/admin/approvals" label={t("Approvals")} Icon={ShieldCheck} />
                                    <MobileRow to="/admin/payments" label={t("Payments")} Icon={Wallet} />
                                    <MobileRow to="/admin/finance" label={t("Finance report")} Icon={BarChart3} />
                                    <MobileRow to="/admin/legal" label={t("Legal pages")} Icon={Scale} />
                                    <MobileRow to="/admin/ads" label={t("Advertising")} Icon={Megaphone} />
                                </div>
                            </>
                        )}

                        {/* Account */}
                        {user && (
                            <>
                                <SectionLabel>{t("Account")}</SectionLabel>
                                <div className="space-y-1">
                                    <MobileRow to="/my-courses" label={t("My learning")} Icon={GraduationCap} />
                                    {showPlan && <MobileRow to="/my-plan" label={t("My plan")} Icon={Crown} />}
                                    <MobileRow to="/notifications" label={t("Notifications")} Icon={Bell} />
                                    <MobileRow to="/profile" label={t("Profile")} Icon={User} />
                                    <MobileRow to="/settings" label={t("Settings")} Icon={Settings} />
                                </div>
                            </>
                        )}
                    </div>

                    {/* Pinned footer: preferences + sign out */}
                    <div className="shrink-0 border-t border-gray-100 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/60 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-3">
                        <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{t("Language")}</span>
                                <LanguageToggle />
                            </div>
                            <button
                                type="button"
                                onClick={toggleTheme}
                                aria-label={theme === "dark" ? t("Switch to light mode") : t("Switch to dark mode")}
                                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 active:scale-95 transition"
                            >
                                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                                {theme === "dark" ? t("Light") : t("Dark")}
                            </button>
                        </div>
                        {user && (
                            <button
                                type="button"
                                onClick={signOut}
                                className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 active:scale-[0.99] transition"
                            >
                                <LogOut className="h-4 w-4" /> {t("Sign out")}
                            </button>
                        )}
                    </div>
                </aside>
            </div>
        </>
    );
};

export default Navbar;