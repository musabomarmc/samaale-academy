// Samaale Academy service worker: makes the website an installable app that opens without internet, and shows
// device notifications (Web Push) even when the website is closed.
//
// What is kept on the device:
//   - the app itself (the page and its built files), so it opens offline
//   - pictures and fonts
//   - course outlines and lesson notes the learner already opened (cleared when they sign out)
// Never kept: anything sent with POST/PUT/DELETE, sign-in and payments, other API answers, videos and lesson files.
//
// A new version waits until the learner taps "Update" in the page (or every tab of the site is closed).

const VERSION = "v1";
const SHELL = `samaale-shell-${VERSION}`;   // the offline page, icons, the last copy of the app's page
const ASSETS = "samaale-assets";             // built files (/assets/…): their names change with every build
const MEDIA = "samaale-media";               // pictures and fonts
const DATA = "samaale-data";                 // course outlines and lesson notes (personal: cleared on sign-out)
const KEEP = [SHELL, ASSETS, MEDIA, DATA];

const OFFLINE_PAGE = "/offline.html";
const APP_PAGE = "/";
const PRECACHE = [OFFLINE_PAGE, "/manifest.webmanifest", "/brand/app/icon-192.png", "/brand/app/icon-512.png", "/brand/logo-mark.png"];

// API answers that may be read offline: the course list and categories, a course with its lesson notes, its videos list
const OFFLINE_API = [/^\/api\/offline\/courses$/, /^\/api\/offline\/categories$/, /^\/api\/offline\/courses\/[\w-]+$/, /^\/api\/course-videos\/lessons\/[\w-]+$/];
const MEDIA_PATHS = [/^\/brand\//, /^\/images\//, /^\/uploads\/course-images\//, /^\/uploads\/avatars\//];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(SHELL);
        await cache.addAll(PRECACHE);
        // the app's page too, when the network allows (it is refreshed on every visit anyway)
        await cache.add(new Request(APP_PAGE, { cache: "reload" })).catch(() => {});
    })());
});

self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
        for (const name of await caches.keys()) if (name.startsWith("samaale-") && !KEEP.includes(name)) await caches.delete(name);
        if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
        await self.clients.claim();
    })());
});

self.addEventListener("message", (event) => {
    if (event.origin && event.origin !== self.location.origin) return;
    // the page's "Update" button
    if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
    // signed out: the learner's saved course data leaves the device
    if (event.data?.type === "CLEAR_USER_DATA") event.waitUntil(caches.delete(DATA));
});

// Keeps a cache from growing for ever (the oldest entries go first)
const trim = async (name, max) => {
    const cache = await caches.open(name);
    const keys = await cache.keys();
    for (const key of keys.slice(0, Math.max(0, keys.length - max))) await cache.delete(key);
};
const storable = (res) => res && res.ok && res.status === 200 && (res.type === "basic" || res.type === "cors");

// The page: always the newest from the network; offline, the last copy (the app then works from its saved files)
const page = async (event) => {
    try {
        const res = (await event.preloadResponse) || await fetch(event.request);
        if (storable(res) && (res.headers.get("content-type") || "").includes("text/html")) {
            const copy = res.clone();
            event.waitUntil(caches.open(SHELL).then((cache) => cache.put(APP_PAGE, copy)));
        }
        return res;
    } catch {
        const shell = await caches.open(SHELL);
        return (await shell.match(APP_PAGE)) || (await shell.match(OFFLINE_PAGE)) || Response.error();
    }
};

// Built files never change under the same name: the saved copy is used, else it is fetched and saved
const cacheFirst = async (event, name, max) => {
    const cached = await caches.match(event.request);
    if (cached) return cached;
    const res = await fetch(event.request);
    if (storable(res)) {
        const copy = res.clone();
        event.waitUntil(caches.open(name).then((cache) => cache.put(event.request, copy)).then(() => trim(name, max)));
    }
    return res;
};

// Pictures and fonts: the saved copy at once, refreshed in the background
const staleWhileRevalidate = async (event, name, max) => {
    const cached = await caches.match(event.request);
    const fresh = fetch(event.request).then((res) => {
        if (storable(res)) {
            const copy = res.clone();
            event.waitUntil(caches.open(name).then((cache) => cache.put(event.request, copy)).then(() => trim(name, max)));
        }
        return res;
    });
    if (cached) {
        event.waitUntil(fresh.catch(() => {}));
        return cached;
    }
    return fresh;
};

// Course data: the newest from the network; offline, what was saved the last time it was opened
const networkFirst = async (event, name, max) => {
    try {
        const res = await fetch(event.request);
        if (storable(res) && !res.headers.has("set-cookie")) {
            const copy = res.clone();
            event.waitUntil(caches.open(name).then((cache) => cache.put(event.request, copy)).then(() => trim(name, max)));
        }
        return res;
    } catch {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        return new Response(JSON.stringify({ success: false, offline: true, message: "You are offline. Connect to the internet and try again." }), {
            status: 503, headers: { "Content-Type": "application/json" }
        });
    }
};

self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET" || request.headers.has("range")) return;
    const url = new URL(request.url);

    if (url.origin !== self.location.origin) {
        if (FONT_HOSTS.includes(url.hostname)) event.respondWith(staleWhileRevalidate(event, MEDIA, 60));
        return;
    }
    if (request.mode === "navigate") return event.respondWith(page(event));
    if (url.pathname.startsWith("/assets/")) return event.respondWith(cacheFirst(event, ASSETS, 400));
    if (MEDIA_PATHS.some((re) => re.test(url.pathname))) return event.respondWith(staleWhileRevalidate(event, MEDIA, 250));
    if (url.pathname.startsWith("/api/") && !url.search && OFFLINE_API.some((re) => re.test(url.pathname))) {
        return event.respondWith(networkFirst(event, DATA, 150));
    }
    if (url.pathname === OFFLINE_PAGE || url.pathname === "/manifest.webmanifest") {
        return event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
    }
    // everything else (other API answers, videos, lesson files, sign-in, payments) goes straight to the network
});

// ---------- device notifications ----------

self.addEventListener("push", (event) => {
    let data;
    try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data?.text() || "" }; }
    const title = data.title || "Samaale Academy";
    event.waitUntil(self.registration.showNotification(title, {
        body: data.body || "",
        icon: "/brand/app/icon-192.png",
        badge: "/brand/logo-mark.png",
        tag: data.tag || undefined,
        renotify: Boolean(data.tag),
        data: { url: data.url || "/notifications" }
    }));
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    // only pages of this site open from a notification
    let url = new URL(event.notification.data?.url || "/notifications", self.location.origin);
    if (url.origin !== self.location.origin) url = new URL("/notifications", self.location.origin);
    event.waitUntil((async () => {
        const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        // a tab of the site is open: bring it to the front on that page
        for (const client of windows) {
            if (new URL(client.url).origin === self.location.origin && "focus" in client) {
                await client.focus();
                if ("navigate" in client) return client.navigate(url.href);
                return undefined;
            }
        }
        return self.clients.openWindow(url.href);
    })());
});
