import { useEffect, useState } from "react";
import i18n, { languageWasChosen } from "../i18n/index.js";
import { NOTICE_KEY } from "./sessionEvents.js";
import { tr } from "../i18n/online.js";

// Academy-wide rules set by admins in Online → Settings: the default language and automatic sign-out
let loading = null;
export const loadSiteSettings = () => {
    loading ??= fetch("/api/public/site")
        .then((res) => res.json())
        .then((res) => res.data || {})
        .catch(() => ({}));
    return loading;
};

// Visitors who never picked a language get the academy's default ("auto" keeps their browser's language)
loadSiteSettings().then(({ defaultLanguage }) => {
    if (["so", "en"].includes(defaultLanguage) && !languageWasChosen() && !String(i18n.language || "").startsWith(defaultLanguage)) i18n.changeLanguage(defaultLanguage);
});

const ACTIVE_KEY = "lastActiveAt";
const EVENTS = ["pointerdown", "keydown", "scroll", "touchstart", "mousemove"];

/**
 * Signs the user out after Settings → "Auto sign-out" minutes without using the site.
 * Activity in any tab counts (shared through localStorage), so reading in one tab keeps the others signed in.
 */
export const useIdleSignOut = (signedIn, signOut) => {
    const [minutes, setMinutes] = useState(0);
    useEffect(() => {
        let cancelled = false;
        loadSiteSettings().then((s) => !cancelled && setMinutes(Number(s.idleMinutes) || 0));
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        if (!signedIn || !minutes) return;
        const limit = minutes * 60 * 1000;
        let last = Date.now();
        const write = (at) => { try { localStorage.setItem(ACTIVE_KEY, String(at)); } catch { /* storage unavailable */ } };
        const read = () => { try { return Number(localStorage.getItem(ACTIVE_KEY)) || 0; } catch { return 0; } };
        write(last);
        const touch = () => {
            const now = Date.now();
            if (now - last > 15000) write(now);   // write at most every 15 seconds
            last = now;
        };
        const check = () => {
            if (Date.now() - Math.max(last, read()) < limit) return;
            try { sessionStorage.setItem(NOTICE_KEY, tr("You were signed out after {{n}} minutes without activity.", { n: minutes })); } catch { /* storage unavailable */ }
            signOut();
        };
        EVENTS.forEach((e) => window.addEventListener(e, touch, { passive: true }));
        const timer = setInterval(check, 20000);
        return () => {
            EVENTS.forEach((e) => window.removeEventListener(e, touch));
            clearInterval(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [signedIn, minutes]);
};
