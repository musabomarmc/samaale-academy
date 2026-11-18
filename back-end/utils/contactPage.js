import mongoose from "mongoose";

// The public Contact page (/contact): what it shows and the office's map address. Admins change it in
// Admin → Contact page; every part can be switched on or off. Saved in the "site_settings" collection (_id "contact").

const collection = () => mongoose.connection.collection("site_settings");

export const CONTACT_PARTS = ["form", "map", "whatsapp", "phone", "email", "address", "hours", "assistant"];

export const CONTACT_DEFAULTS = () => ({
    show: Object.fromEntries(CONTACT_PARTS.map((part) => [part, true])),
    headline: "",
    intro: "",
    whatsapp: "+252 61 228 5780",
    phone: "+252 61 228 5780",
    email: "info@samaaleacademy.com",
    // the address people read, and where the map points (an address, a place name, "lat,lng" or a Google Maps link)
    address: "Mogadishu, Somalia",
    mapQuery: "Mogadishu, Somalia",
    mapZoom: 15,
    hours: [
        { days: "Saturday – Thursday", time: "8:00 – 17:00" },
        { days: "Friday", time: "Closed" }
    ],
    responseNote: "We usually reply within 24 hours."
});

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const PHONE_RE = /^\+?[0-9\s-]{7,20}$/;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

// What the map should search for: coordinates or a place from a pasted Google Maps link, else the text itself
export const mapTarget = (raw) => {
    const value = text(raw, 500);
    if (!value) return "";
    const coords = /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/.exec(value) || /^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/.exec(value);
    if (coords) return `${coords[1]},${coords[2]}`;
    if (/^https?:\/\//i.test(value)) {
        try {
            const url = new URL(value);
            const q = url.searchParams.get("q") || url.searchParams.get("query");
            if (q) return text(q, 200);
            const place = /\/maps\/place\/([^/]+)/.exec(url.pathname);
            if (place) return text(decodeURIComponent(place[1]).replace(/\+/g, " "), 200);
        } catch { /* not a link */ }
        return "";
    }
    return value.slice(0, 200);
};

// Checks what an admin sends. Returns { value } or { error }.
export const readContactPage = (body = {}) => {
    const d = CONTACT_DEFAULTS();
    const show = Object.fromEntries(CONTACT_PARTS.map((part) => [part, body.show?.[part] !== false]));
    const value = {
        show,
        headline: text(body.headline, 120),
        intro: text(body.intro, 400),
        whatsapp: text(body.whatsapp, 20),
        phone: text(body.phone, 20),
        email: text(body.email, 120).toLowerCase(),
        address: text(body.address, 200),
        mapQuery: text(body.mapQuery, 500),
        mapZoom: Number.isInteger(Number(body.mapZoom)) && Number(body.mapZoom) >= 3 && Number(body.mapZoom) <= 20 ? Number(body.mapZoom) : d.mapZoom,
        hours: (Array.isArray(body.hours) ? body.hours : []).slice(0, 7)
            .map((h) => ({ days: text(h?.days, 60), time: text(h?.time, 60) }))
            .filter((h) => h.days || h.time),
        responseNote: text(body.responseNote, 200)
    };
    if (value.whatsapp && !PHONE_RE.test(value.whatsapp)) return { error: "Enter a valid WhatsApp number" };
    if (value.phone && !PHONE_RE.test(value.phone)) return { error: "Enter a valid phone number" };
    if (value.email && !EMAIL_RE.test(value.email)) return { error: "Enter a valid email address" };
    if (value.mapQuery && !mapTarget(value.mapQuery)) return { error: "The map address could not be read. Type the address, or paste a Google Maps link or coordinates (e.g. 2.0469, 45.3182)." };
    if (show.map && !mapTarget(value.mapQuery || value.address)) return { error: "Add the map address, or switch the map off" };
    for (const part of ["whatsapp", "phone", "email", "address"]) {
        if (show[part] && !value[part]) return { error: `Add the ${part === "address" ? "address" : part === "email" ? "email address" : `${part} number`}, or switch it off` };
    }
    if (show.hours && !value.hours.length) return { error: "Add the office hours, or switch them off" };
    return { value };
};

export const loadContactPage = async () => {
    const saved = await collection().findOne({ _id: "contact" });
    const d = CONTACT_DEFAULTS();
    if (!saved) return d;
    const { _id, updatedAt, updatedBy, ...rest } = saved; // eslint-disable-line no-unused-vars
    return { ...d, ...rest, show: { ...d.show, ...rest.show } };
};

export const saveContactPage = async (value, by) => {
    await collection().updateOne({ _id: "contact" }, { $set: { ...value, updatedAt: new Date(), updatedBy: by } }, { upsert: true });
    return loadContactPage();
};

// What visitors receive: only the parts that are switched on, with the map ready to embed
export const publicContactPage = (page) => {
    const on = (part) => page.show?.[part] !== false;
    const target = on("map") ? mapTarget(page.mapQuery || page.address) : "";
    return {
        show: page.show,
        headline: page.headline, intro: page.intro, responseNote: page.responseNote,
        whatsapp: on("whatsapp") ? page.whatsapp : "",
        phone: on("phone") ? page.phone : "",
        email: on("email") ? page.email : "",
        address: on("address") ? page.address : "",
        hours: on("hours") ? page.hours : [],
        map: target ? {
            embed: `https://www.google.com/maps?q=${encodeURIComponent(target)}&z=${page.mapZoom || 15}&output=embed`,
            link: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(target)}`
        } : null
    };
};
