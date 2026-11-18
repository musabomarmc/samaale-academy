// Device notifications (Web Push) in the browser: turn them on or off for this device (public/sw.js shows them)

export const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

// "granted" | "denied" | "default" | "unsupported"
export const pushPermission = () => (pushSupported() ? Notification.permission : "unsupported");

const registration = async () => {
    const existing = await navigator.serviceWorker.getRegistration("/");
    return existing || navigator.serviceWorker.register("/sw.js", { scope: "/" });
};

const keyBytes = (base64) => {
    const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
    return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
};

const post = (url, body) => fetch(url, {
    method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
}).then((r) => r.json()).catch(() => ({ success: false, message: "Could not reach the server" }));

// Is this device subscribed right now?
export const pushEnabled = async () => {
    if (!pushSupported() || Notification.permission !== "granted") return false;
    const reg = await navigator.serviceWorker.getRegistration("/");
    return Boolean(await reg?.pushManager.getSubscription());
};

// Asks the browser, subscribes and tells the server. Resolves { success, message }.
export const enablePush = async () => {
    if (!pushSupported()) return { success: false, message: "This browser cannot show notifications. On iPhone, add the site to the Home Screen first." };
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return { success: false, message: "Notifications are blocked. Allow them in the browser's site settings, then try again." };
    const key = await fetch("/api/push/key").then((r) => r.json()).catch(() => null);
    if (!key?.success) return { success: false, message: "Could not reach the server" };
    const reg = await registration();
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key.data.publicKey) });
    return post("/api/push/subscribe", sub.toJSON());
};

export const disablePush = async () => {
    const reg = pushSupported() ? await navigator.serviceWorker.getRegistration("/") : null;
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return { success: true, message: "Device notifications are off for this device" };
    const res = await post("/api/push/unsubscribe", { endpoint: sub.endpoint });
    await sub.unsubscribe().catch(() => {});
    return res;
};

export const sendTestPush = () => post("/api/push/test", {});

// Keeps the service worker installed (so taps on notifications open the site) once the user has said yes before
export const registerServiceWorker = () => {
    if (pushSupported() && Notification.permission === "granted") registration().catch(() => {});
};
