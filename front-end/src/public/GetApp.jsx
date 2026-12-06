import { useState } from "react";
import { Link } from "react-router-dom";
import {
    Bell, CheckCircle2, Copy, Download, ExternalLink, Globe, Laptop, MonitorSmartphone, MoreVertical, Plus, RefreshCw, Share, ShieldCheck,
    Smartphone, SquarePlus, Tablet, WifiOff, Zap
} from "lucide-react";
import PageHero from "../components/PageHero.jsx";
import LogoMark from "../../public/brand/logo-mark.png";
import { devicePlatform, installApp, isStandalone, useAppState } from "../utils/pwa.js";
import { useT } from "../i18n/online.js";

const appLink = () => `${window.location.origin}/app`;

const FEATURES = [
    [Smartphone, "On your home screen", "Opens full screen with its own icon, like any other app."],
    [WifiOff, "Works offline", "Pages and lesson notes you opened before stay readable without internet."],
    [Bell, "Notifications", "Hear about new lessons, classes, payments and messages right away."],
    [RefreshCw, "Always up to date", "Updates itself. There is nothing to download again."],
    [Zap, "Small and fast", "Less than 1 MB, so it fits on any phone and opens quickly."],
    [ShieldCheck, "Safe", "The same secure connection (HTTPS) and the same account as the website."]
];

const Step = ({ n, Icon, children }) => (
    <li className="flex items-start gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-600 text-xs font-bold text-white">{n}</span>
        <span className="pt-0.5 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
            {children}
            {Icon && <Icon aria-hidden className="ml-1.5 inline h-4 w-4 align-[-3px] text-blue-600 dark:text-sky-400" />}
        </span>
    </li>
);

const DeviceCard = ({ Icon, title, children, highlight }) => (
    <section className={`rounded-2xl border bg-white p-5 dark:bg-gray-900 ${highlight ? "border-blue-400 ring-2 ring-blue-500/20 dark:border-blue-700" : "border-gray-200 dark:border-gray-800"}`}>
        <h3 className="mb-4 flex items-center gap-2 font-bold text-gray-900 dark:text-white"><Icon className="h-5 w-5 text-blue-600 dark:text-sky-400" /> {title}</h3>
        <ol className="space-y-3">{children}</ol>
    </section>
);

// Copies the app's address (to open it in another browser or send it to a phone)
const CopyLink = ({ className = "" }) => {
    const t = useT();
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            const device = devicePlatform();
            // phones: the share sheet (WhatsApp, Messages…); computers and in-app browsers: copy
            if (navigator.share && !device.desktop && !device.inApp) await navigator.share({ title: "Samaale Academy", url: appLink() });
            else { await navigator.clipboard.writeText(appLink()); setCopied(true); setTimeout(() => setCopied(false), 2500); }
        } catch { /* closed the share sheet */ }
    };
    return (
        <button type="button" onClick={copy} className={`inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800 ${className}`}>
            {copied ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            {copied ? t("Link copied") : t("Copy the app link")}
        </button>
    );
};

// The main box: what to do on this device right now
const InstallBox = () => {
    const t = useT();
    const { installEvent, installed } = useAppState();
    const device = devicePlatform();
    const [result, setResult] = useState("");

    const box = "mx-auto max-w-xl rounded-3xl border border-white/15 bg-white/10 p-6 text-left text-white backdrop-blur";
    if (isStandalone()) return <div className={box}><p className="flex items-center gap-2 text-lg font-bold"><CheckCircle2 className="h-6 w-6 text-emerald-400" /> {t("You are using the app")}</p><p className="mt-1 text-sm text-blue-100/80">{t("Samaale Academy is installed on this device.")}</p></div>;
    if (installed || result === "accepted") return <div className={box}><p className="flex items-center gap-2 text-lg font-bold"><CheckCircle2 className="h-6 w-6 text-emerald-400" /> {t("The app is installed")}</p><p className="mt-1 text-sm text-blue-100/80">{t("Open Samaale Academy from your home screen or app list.")}</p></div>;

    if (device.inApp) return (
        <div className={box}>
            <p className="flex items-center gap-2 text-lg font-bold"><ExternalLink className="h-5 w-5 text-amber-300" /> {t("Open this page in your browser first")}</p>
            <p className="mt-2 text-sm leading-relaxed text-blue-100/85">{device.ios
                ? t("You opened the link inside another app (like WhatsApp or Facebook), which cannot install apps. Tap the menu (⋯ or the compass) and choose \"Open in Safari\".")
                : t("You opened the link inside another app (like WhatsApp or Facebook), which cannot install apps. Tap the menu (⋮) and choose \"Open in Chrome\" or \"Open in browser\".")}</p>
            <CopyLink className="mt-4" />
        </div>
    );

    if (installEvent) return (
        <div className={`${box} text-center`}>
            <button type="button" onClick={async () => setResult(await installApp())}
                className="inline-flex items-center gap-2.5 rounded-2xl bg-white px-7 py-4 text-lg font-extrabold text-blue-700 shadow-xl shadow-blue-950/40 transition hover:scale-[1.02] hover:bg-blue-50">
                <Download className="h-6 w-6" /> {t("Install the app")}
            </button>
            <p className="mt-3 text-sm text-blue-100/80">{result === "dismissed" ? t("Changed your mind? Tap the button again any time.") : t("Free. No Play Store or App Store needed.")}</p>
        </div>
    );

    if (device.ios) return (
        <div className={box}>
            <p className="mb-4 text-lg font-bold">{device.iosSafari ? t("Install on iPhone or iPad") : t("Install from Safari")}</p>
            {!device.iosSafari && <p className="mb-4 text-sm text-blue-100/85">{t("On iPhone and iPad, open samaaleacademy.com/app in Safari, then:")}</p>}
            <ol className="space-y-3 text-sm [&_span]:!text-blue-50">
                <Step n="1" Icon={Share}>{t("Tap the Share button")}</Step>
                <Step n="2" Icon={SquarePlus}>{t("Scroll down and tap \"Add to Home Screen\"")}</Step>
                <Step n="3" Icon={Plus}>{t("Tap \"Add\" — the Samaale icon appears on your home screen")}</Step>
            </ol>
        </div>
    );

    // No install offer from this browser (yet): its own menu, or another browser
    return (
        <div className={box}>
            <p className="mb-2 text-lg font-bold">{device.firefoxDesktop ? t("This browser cannot install apps") : t("Install from your browser menu")}</p>
            <p className="text-sm leading-relaxed text-blue-100/85">{device.firefoxDesktop
                ? t("Open samaaleacademy.com/app in Google Chrome or Microsoft Edge to install the app. You can also keep using the website here: everything works the same.")
                : device.android
                    ? t("Tap the browser menu (⋮) and choose \"Install app\" or \"Add to Home screen\". If you do not see it, open this page in Google Chrome.")
                    : t("Click the install icon at the right end of the address bar, or open the browser menu (⋮) and choose \"Install Samaale Academy\". Works in Chrome and Edge.")}</p>
            <CopyLink className="mt-4" />
        </div>
    );
};

const GetApp = () => {
    const t = useT();
    const device = devicePlatform();

    return (
        <div className="bg-gray-50 dark:bg-gray-950">
            <PageHero eyebrow="Samaale Academy app" title="Get the app" subtitle="Install Samaale Academy on your phone, tablet or computer, straight from this website. Free, no Play Store or App Store needed."
                visual={
                    <div className="flex justify-center">
                        <div className="relative">
                            <div aria-hidden className="absolute inset-0 scale-125 rounded-[2.5rem] bg-blue-500/30 blur-3xl" />
                            <div className="relative grid h-40 w-40 place-items-center rounded-[2.5rem] bg-white shadow-2xl shadow-blue-950/50 sm:h-48 sm:w-48">
                                <img src={LogoMark} alt={t("Samaale Academy logo")} className="h-32 w-32 object-contain sm:h-40 sm:w-40" />
                            </div>
                            <p className="mt-4 text-center text-sm font-semibold text-blue-100">Samaale Academy</p>
                        </div>
                    </div>
                }>
                <InstallBox />
            </PageHero>

            <div className="mx-auto max-w-6xl space-y-14 px-4 py-14 sm:px-6 lg:px-8">
                {/* why install */}
                <section>
                    <h2 className="mb-6 text-center text-2xl font-extrabold text-gray-900 dark:text-white">{t("Why use the app")}</h2>
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {FEATURES.map(([Icon, title, text]) => (
                            <li key={title} className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                                <span className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-sky-400"><Icon className="h-5 w-5" /></span>
                                <h3 className="font-bold text-gray-900 dark:text-white">{t(title)}</h3>
                                <p className="mt-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{t(text)}</p>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* every device */}
                <section>
                    <h2 className="mb-2 text-center text-2xl font-extrabold text-gray-900 dark:text-white">{t("How to install on each device")}</h2>
                    <p className="mb-6 text-center text-sm text-gray-500 dark:text-gray-400">{t("Open samaaleacademy.com/app on the device, then follow its steps.")}</p>
                    <div className="grid gap-4 md:grid-cols-3">
                        <DeviceCard Icon={Smartphone} title={t("Android phone or tablet")} highlight={device.android}>
                            <Step n="1">{t("Open samaaleacademy.com/app in Google Chrome")}</Step>
                            <Step n="2" Icon={Download}>{t("Tap \"Install the app\" at the top of this page")}</Step>
                            <Step n="3" Icon={MoreVertical}>{t("No button? Tap the menu and choose \"Install app\" or \"Add to Home screen\"")}</Step>
                        </DeviceCard>
                        <DeviceCard Icon={Tablet} title={t("iPhone or iPad")} highlight={device.ios}>
                            <Step n="1">{t("Open samaaleacademy.com/app in Safari")}</Step>
                            <Step n="2" Icon={Share}>{t("Tap the Share button")}</Step>
                            <Step n="3" Icon={SquarePlus}>{t("Tap \"Add to Home Screen\", then \"Add\"")}</Step>
                        </DeviceCard>
                        <DeviceCard Icon={Laptop} title={t("Computer (Windows, Mac, Linux)")} highlight={device.desktop}>
                            <Step n="1">{t("Open samaaleacademy.com/app in Google Chrome or Microsoft Edge")}</Step>
                            <Step n="2" Icon={MonitorSmartphone}>{t("Click \"Install the app\" at the top, or the install icon in the address bar")}</Step>
                            <Step n="3">{t("The app opens in its own window and is added to your Start menu or Dock")}</Step>
                        </DeviceCard>
                    </div>
                </section>

                {/* when installing does not work */}
                <section className="rounded-3xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-900/50 dark:bg-amber-950/20 sm:p-8">
                    <h2 className="mb-4 text-xl font-extrabold text-gray-900 dark:text-white">{t("Cannot install the app?")}</h2>
                    <ul className="space-y-3 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                        <li><strong>{t("Opened from WhatsApp, Facebook or Instagram?")}</strong> {t("Those apps open links in their own small browser, which cannot install apps. Open the link in Chrome (Android) or Safari (iPhone).")}</li>
                        <li><strong>{t("Old phone or browser?")}</strong> {t("Update Chrome or Safari, or update your phone. iPhones need iOS 16.4 or newer for notifications.")}</li>
                        <li><strong>{t("Firefox on a computer?")}</strong> {t("Firefox on computers cannot install apps. Use Chrome or Edge.")}</li>
                        <li className="flex items-start gap-2 rounded-2xl bg-white p-4 dark:bg-gray-900"><Globe className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-sky-400" /><span><strong>{t("You can always use the website.")}</strong> {t("Everything in the app works the same at samaaleacademy.com in any browser: your account, courses, lessons and certificates.")}</span></li>
                    </ul>
                    <div className="mt-5 flex flex-wrap gap-3">
                        <CopyLink />
                        <Link to="/contact" className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700">{t("Ask us for help")}</Link>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default GetApp;
