// Samaale Academy service worker: shows device notifications (Web Push) in the phone's or computer's
// notification area, even when the website is closed, and opens the right page when one is tapped.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
    let data = {};
    try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data?.text() || "" }; }
    const title = data.title || "Samaale Academy";
    event.waitUntil(self.registration.showNotification(title, {
        body: data.body || "",
        icon: "/brand/logo-mark.png",
        badge: "/brand/logo-mark.png",
        tag: data.tag || undefined,
        renotify: Boolean(data.tag),
        data: { url: data.url || "/notifications" }
    }));
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const url = new URL(event.notification.data?.url || "/notifications", self.location.origin).href;
    event.waitUntil((async () => {
        const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        // a tab of the site is open: bring it to the front on that page
        for (const client of windows) {
            if (new URL(client.url).origin === self.location.origin && "focus" in client) {
                await client.focus();
                if ("navigate" in client) return client.navigate(url);
                return undefined;
            }
        }
        return self.clients.openWindow(url);
    })());
});
