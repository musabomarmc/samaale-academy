// The installable app (PWA): the service worker (public/sw.js), "Install the app", and "a new version is ready".
// startApp() runs once in main.jsx, before React, so the browser's install offer is never missed.
import { useSyncExternalStore } from "react";

const state = { installEvent: null, installed: false, updateReady: false };
let waiting = null;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());
let snapshot = { ...state };
const set = (patch) => {
    Object.assign(state, patch);
    snapshot = { ...state };
    emit();
};

// Opened as the installed app (not in a browser tab)
export const isStandalone = () => typeof window !== "undefined"
    && (window.matchMedia?.("(display-mode: standalone)").matches || window.matchMedia?.("(display-mode: minimal-ui)").matches || window.navigator.standalone === true);

// Where the page is open, for the right install steps
export const devicePlatform = () => {
    const ua = navigator.userAgent || "";
    const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const android = /Android/i.test(ua);
    // WhatsApp, Facebook, Instagram, TikTok… open links in their own small browser, which cannot install apps
    const inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|TikTok|musical_ly|WhatsApp|GSA\//i.test(ua) || (android && /; wv\)/.test(ua));
    const iosSafari = ios && !inApp && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
    const firefoxDesktop = !ios && !android && /Firefox\//i.test(ua);
    const samsung = /SamsungBrowser/i.test(ua);
    return { ios, android, desktop: !ios && !android, inApp, iosSafari, firefoxDesktop, samsung };
};

const watchWorker = (reg) => {
    const ready = (worker) => {
        // a new version waits only when an older one runs this page (the very first install starts at once)
        if (worker && navigator.serviceWorker.controller) {
            waiting = worker;
            set({ updateReady: true });
        }
    };
    if (reg.waiting) ready(reg.waiting);
    reg.addEventListener("updatefound", () => {
        const worker = reg.installing;
        worker?.addEventListener("statechange", () => worker.state === "installed" && ready(worker));
    });
};

export const startApp = () => {
    if (typeof window === "undefined") return;
    window.addEventListener("beforeinstallprompt", (event) => {
        event.preventDefault();          // our own "Install the app" button shows the offer
        set({ installEvent: event });
    });
    window.addEventListener("appinstalled", () => set({ installEvent: null, installed: true }));
    if (isStandalone()) set({ installed: true });

    // The service worker only in the built website (never while developing: it would keep old files)
    if (!("serviceWorker" in navigator) || !import.meta.env.PROD) return;
    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!reloading && waiting) {
            reloading = true;
            window.location.reload();
        }
    });
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js", { scope: "/" }).then((reg) => {
            watchWorker(reg);
            // look for a new version every hour and when the app comes back to the front
            setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
            document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && reg.update().catch(() => {}));
        }).catch(() => {});
    });
};

// "Install the app": the browser's own install window. Resolves "accepted" | "dismissed" | "unavailable".
export const installApp = async () => {
    const event = state.installEvent;
    if (!event) return "unavailable";
    event.prompt();
    const { outcome } = await event.userChoice.catch(() => ({ outcome: "dismissed" }));
    set({ installEvent: null, installed: outcome === "accepted" || state.installed });
    return outcome;
};

// "Update": the new version takes over and the page reloads once
export const applyUpdate = () => {
    if (!waiting) return window.location.reload();
    waiting.postMessage({ type: "SKIP_WAITING" });
};
export const dismissUpdate = () => set({ updateReady: false });

// Lessons this learner was allowed to open on this device: offline, their notes can still be read
// (the access check needs the internet). Only lesson ids are kept, never the lessons themselves.
const OPENED = "samaale-offline-lessons";
const openedList = () => { try { return JSON.parse(localStorage.getItem(OPENED) || "[]"); } catch { return []; } };
export const rememberOpenedLesson = (userId, lessonKey) => {
    if (!userId) return;
    const entry = `${userId}:${lessonKey}`;
    try { localStorage.setItem(OPENED, JSON.stringify([entry, ...openedList().filter((e) => e !== entry)].slice(0, 500))); } catch { /* storage full */ }
};
export const openedBefore = (userId, lessonKey) => Boolean(userId) && openedList().includes(`${userId}:${lessonKey}`);

// Signed out: course outlines and notes saved for offline reading leave this device
export const clearOfflineUserData = () => {
    try { localStorage.removeItem(OPENED); } catch { /* storage unavailable */ }
    try {
        navigator.serviceWorker?.controller?.postMessage({ type: "CLEAR_USER_DATA" });
        window.caches?.delete("samaale-data").catch(() => {});
    } catch { /* no offline storage here */ }
};

// { installEvent, installed, updateReady } — re-renders when any of them changes
export const useAppState = () => useSyncExternalStore(
    (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    () => snapshot,
    () => snapshot
);
