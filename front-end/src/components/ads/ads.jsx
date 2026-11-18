/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Loader2, Megaphone, X } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { useSubscription } from "../../context/subscription.context.jsx";
import { useT, verbatim } from "../../i18n/online.js";

// Advertising. The admin writes the ads (Admin → Advertising) and chooses where each one appears:
//   lesson     a break before a video for learners without a paid plan; it can be closed after a 5-second countdown
//   dashboard  a banner on the student dashboard and My learning
//   courses    a banner on the course catalog
// Learners with a paid plan (or who bought the course), teachers and admins never see ads.

export const AD_SECONDS = 5;

// Ads are fetched once per place and kept for a few minutes
const cache = new Map();
const TTL = 5 * 60 * 1000;

const loadAds = (placement) => {
    const hit = cache.get(placement);
    if (hit && Date.now() - hit.at < TTL) return hit.promise;
    const promise = fetch(`/api/public/ads?placement=${placement}`)
        .then((r) => r.json())
        .then((res) => (res.success ? res.data : []))
        .catch(() => []);
    cache.set(placement, { at: Date.now(), promise });
    return promise;
};

// Ads for one place, or null while they load. Nothing is fetched when `enabled` is false.
export const useAds = (placement, enabled = true) => {
    const [state, setState] = useState({ placement: null, ads: null });
    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;
        loadAds(placement).then((ads) => { if (!cancelled) setState({ placement, ads }); });
        return () => { cancelled = true; };
    }, [placement, enabled]);
    if (!enabled) return [];
    return state.placement === placement ? state.ads : null;
};

// Does this visitor see ads? Guests do (banners only); students do until they hold a paid plan or own the course.
export const useAdsEnabled = (courseId) => {
    const { user } = useApi();
    const { summary, loaded, ownsCourse } = useSubscription();
    if (!user) return true;
    if (user.role !== "student" || !loaded || !summary) return false;
    if (summary.staff || summary.unlimited) return false;
    if (summary.current && summary.current.plan !== "trial") return false;
    if (courseId && ownsCourse(courseId)) return false;
    return true;
};

const track = (id, what) => { fetch(`/api/public/ads/${id}/${what}`, { method: "POST" }).catch(() => {}); };

// Counts one view per ad while it is on the screen
const useViewCount = (ad, counted) => {
    const done = useRef(new Set());
    useEffect(() => {
        if (!ad?.id || !counted || done.current.has(ad.id)) return;
        done.current.add(ad.id);
        track(ad.id, "view");
    }, [ad?.id, counted]);
};

// An ad's link: another website opens in a new tab, a page of this site in the same tab
const AdLink = ({ ad, className, children, onClick }) => {
    const inside = ad.link?.startsWith("/");
    const click = () => { track(ad.id, "click"); onClick?.(); };
    if (!ad.link) return <div className={className}>{children}</div>;
    return inside
        ? <Link to={ad.link} onClick={click} className={className}>{children}</Link>
        : <a href={ad.link} target="_blank" rel="noopener noreferrer sponsored" onClick={click} className={className}>{children}</a>;
};

const Picture = ({ ad, className }) => (ad.image
    ? <img src={ad.image} alt="" loading="lazy" className={`object-cover ${className}`} />
    : <span aria-hidden className={`flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-700 text-white ${className}`}><Megaphone className="h-8 w-8" /></span>);

const Label = () => {
    const t = useT();
    return <span className="rounded-md bg-gray-900/80 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">{t("Ad")}</span>;
};

// A banner on a page. Shows one of the ads running for this place; nothing when there are none.
export const AdBanner = ({ placement, className = "" }) => {
    const t = useT();
    const enabled = useAdsEnabled();
    const { user } = useApi();
    const ads = useAds(placement, enabled);
    const ad = ads?.[0];
    useViewCount(ad, Boolean(ad));
    if (!ad) return null;

    return (
        <aside aria-label={t("Advertisement")} className={`relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900 ${className}`}>
            <AdLink ad={ad} className="flex flex-col sm:flex-row items-stretch gap-0 sm:gap-5 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition">
                <Picture ad={ad} className="h-36 w-full sm:h-auto sm:w-56 shrink-0" />
                <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-4 sm:py-5 sm:pl-0 sm:pr-6">
                    <span className="flex items-center gap-2">
                        <Label />
                        {ad.advertiser && <span className="truncate text-xs text-gray-500 dark:text-gray-400">{verbatim(ad.advertiser)}</span>}
                    </span>
                    <span className="text-lg font-bold text-gray-900 dark:text-white">{verbatim(ad.title)}</span>
                    {ad.text && <span className="text-sm text-gray-600 dark:text-gray-400">{verbatim(ad.text)}</span>}
                    {ad.link && (
                        <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
                            {ad.cta ? verbatim(ad.cta) : t("Learn more")} <ExternalLink className="h-3.5 w-3.5" />
                        </span>
                    )}
                </span>
            </AdLink>
            {user?.role === "student" && (
                <Link to="/pricing" className="block border-t border-gray-100 px-4 py-2 text-xs text-gray-500 hover:text-blue-600 dark:border-gray-800 dark:text-gray-400 dark:hover:text-sky-400">
                    {t("Want no ads? Any paid plan removes them.")}
                </Link>
            )}
        </aside>
    );
};

// The ad itself, big, with the countdown and the close button. `seconds` is what is left (0 = can be closed).
export const AdBreakView = ({ ad, seconds, onClose, showUpgrade = true }) => {
    const t = useT();
    const ready = seconds <= 0;

    return (
        <section aria-label={t("Advertisement")} className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                <span className="flex min-w-0 items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                    <Label />
                    <span className="truncate">{ad.advertiser ? verbatim(ad.advertiser) : t("Your video starts after this ad")}</span>
                </span>
                {ready ? (
                    <button type="button" onClick={onClose} autoFocus
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200">
                        <X className="h-4 w-4" /> {t("Close ad")}
                    </button>
                ) : (
                    <span role="timer" aria-label={t("You can close this ad in {{n}} seconds", { n: seconds })}
                        className="inline-flex items-center gap-2 rounded-xl bg-gray-100 px-3.5 py-2 text-sm font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                        {t("Close in")}
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-xs font-bold tabular-nums text-white dark:bg-white dark:text-gray-900">{seconds}</span>
                    </span>
                )}
            </div>

            <AdLink ad={ad} className="grid md:grid-cols-2">
                <Picture ad={ad} className="aspect-video w-full md:aspect-auto md:min-h-64" />
                <span className="flex flex-col justify-center gap-3 p-6 sm:p-8">
                    <span className="text-2xl font-extrabold text-gray-900 dark:text-white">{verbatim(ad.title)}</span>
                    {ad.text && <span className="text-gray-600 dark:text-gray-400">{verbatim(ad.text)}</span>}
                    {ad.link && (
                        <span className="mt-2 inline-flex w-fit items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white">
                            {ad.cta ? verbatim(ad.cta) : t("Learn more")} <ExternalLink className="h-4 w-4" />
                        </span>
                    )}
                </span>
            </AdLink>

            {showUpgrade && (
                <Link to="/pricing" className="block border-t border-gray-100 px-4 py-2.5 text-center text-xs text-gray-500 hover:text-blue-600 dark:border-gray-800 dark:text-gray-400 dark:hover:text-sky-400">
                    {t("Want no ads? Any paid plan removes them.")}
                </Link>
            )}
        </section>
    );
};

// Counts down from AD_SECONDS to 0 (by the clock, so a busy or background tab does not slow it down)
const useCountdown = (running) => {
    const [seconds, setSeconds] = useState(AD_SECONDS);
    useEffect(() => {
        if (!running) return;
        const end = Date.now() + AD_SECONDS * 1000;
        const tick = () => setSeconds(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
        tick();
        const timer = setInterval(tick, 250);
        return () => clearInterval(timer);
    }, [running]);
    return seconds;
};

// The break before a video. Renders the ad until the learner closes it (possible after the countdown), then calls onDone.
// With no ad running (or when they cannot be loaded) it calls onDone straight away, so a lesson is never blocked.
// `ad` shows a given ad (the admin's preview) instead of fetching.
export const LessonAdBreak = ({ onDone, ad: given }) => {
    const t = useT();
    const ads = useAds("lesson", !given);
    const ad = given || ads?.[0];
    const seconds = useCountdown(Boolean(ad));
    useViewCount(given ? null : ad, Boolean(ad));

    const none = !given && ads !== null && !ads[0];
    useEffect(() => { if (none) onDone(); }, [none]); // eslint-disable-line react-hooks/exhaustive-deps

    if (!ad) {
        return (
            <div role="status" aria-label={t("Loading")} className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-14 sm:py-24 dark:border-gray-800 dark:bg-gray-900">
                <Loader2 className="h-7 w-7 animate-spin text-gray-400" />
            </div>
        );
    }
    return <AdBreakView ad={ad} seconds={seconds} onClose={onDone} />;
};
