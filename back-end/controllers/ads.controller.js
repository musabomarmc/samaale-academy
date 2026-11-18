import fs from "fs";
import path from "path";
import adTable, { AD_PLACEMENTS } from "../models/ad.model.js";
import { COURSE_IMAGE_DIR, COURSE_IMAGE_RE } from "../config/upload.js";
import { serverError } from "../utils/http.js";

const imageUrl = (name) => (name ? `/uploads/course-images/${name}` : "");
const imageName = (value) => {
    const name = String(value || "").replace(/^\/uploads\/course-images\//, "");
    return COURSE_IMAGE_RE.test(name) && fs.existsSync(path.join(COURSE_IMAGE_DIR, name)) ? name : "";
};

const text = (value, max) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "");

// An ad opens another website (https://…) or a page of this site (/pricing)
const readLink = (value) => {
    const link = text(value, 500);
    if (!link) return "";
    if (/^\/(?!\/)/.test(link)) return link;
    try {
        const url = new URL(link);
        return ["https:", "http:"].includes(url.protocol) ? url.href : null;
    } catch {
        return null;
    }
};

const readDate = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date;
};

const live = (now = new Date()) => ({
    active: true,
    $and: [
        { $or: [{ startsAt: null }, { startsAt: { $exists: false } }, { startsAt: { $lte: now } }] },
        { $or: [{ endsAt: null }, { endsAt: { $exists: false } }, { endsAt: { $gt: now } }] }
    ]
});

const publicShape = (ad) => ({
    id: ad._id, title: ad.title, text: ad.text, advertiser: ad.advertiser, image: imageUrl(ad.image), link: ad.link, cta: ad.cta
});

const adminShape = (ad, now = new Date()) => ({
    id: ad._id, title: ad.title, text: ad.text, advertiser: ad.advertiser, image: imageUrl(ad.image), link: ad.link, cta: ad.cta,
    placements: ad.placements, active: ad.active, startsAt: ad.startsAt || null, endsAt: ad.endsAt || null,
    views: ad.views, clicks: ad.clicks, createdAt: ad.createdAt,
    // running = shown to visitors right now
    status: !ad.active ? "paused" : ad.startsAt && ad.startsAt > now ? "scheduled" : ad.endsAt && ad.endsAt <= now ? "ended" : "running"
});

const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
};

// GET /api/public/ads?placement=lesson|dashboard|courses → the ads running there, in random order
export const list_ads = async (req, res) => {
    const placement = String(req.query.placement || "");
    if (!AD_PLACEMENTS.includes(placement)) return res.status(400).json({ success: false, message: "Unknown ad place" });
    try {
        const ads = await adTable.find({ ...live(), placements: placement }).limit(30).lean();
        return res.json({ success: true, data: shuffle(ads).slice(0, 5).map(publicShape) });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/public/ads/:id/view and /click: counters for the admin's report
const count = (field) => async (req, res) => {
    try {
        const ad = await adTable.findByIdAndUpdate(req.params.id, { $inc: { [field]: 1 } }, { projection: "_id" });
        return ad ? res.json({ success: true }) : res.status(404).json({ success: false, message: "Not found" });
    } catch (error) {
        return serverError(res, error);
    }
};
export const count_view = count("views");
export const count_click = count("clicks");

// ---------- admin ----------

// GET /api/admin/ads
export const admin_list = async (req, res) => {
    try {
        const now = new Date();
        const ads = await adTable.find().sort({ createdAt: -1 }).lean();
        return res.json({ success: true, data: ads.map((ad) => adminShape(ad, now)) });
    } catch (error) {
        return serverError(res, error);
    }
};

// The picture is uploaded first through POST /api/online/manage/course-image (admins), then its address is sent here

const readForm = (body, { partial }) => {
    const values = {};
    const bad = (message) => ({ error: message });

    if (!partial || body.title !== undefined) {
        values.title = text(body.title, 80);
        if (!values.title) return bad("Give the ad a title");
    }
    if (body.text !== undefined) values.text = text(body.text, 240);
    if (body.advertiser !== undefined) values.advertiser = text(body.advertiser, 60);
    if (body.cta !== undefined) values.cta = text(body.cta, 30);
    if (body.image !== undefined) values.image = imageName(body.image);
    if (body.link !== undefined) {
        const link = readLink(body.link);
        if (link === null) return bad("The link must start with https:// (or / for a page of this site)");
        values.link = link;
    }
    if (body.placements !== undefined) {
        const places = [...new Set(Array.isArray(body.placements) ? body.placements : [])].filter((p) => AD_PLACEMENTS.includes(p));
        if (!places.length) return bad("Choose where the ad appears");
        values.placements = places;
    }
    if (body.active !== undefined) values.active = body.active === true;
    for (const field of ["startsAt", "endsAt"]) {
        if (body[field] === undefined) continue;
        const date = readDate(body[field]);
        if (date === undefined) return bad("That date is not valid");
        values[field] = date;
    }
    if (values.startsAt && values.endsAt && values.endsAt <= values.startsAt) return bad("The end date must be after the start date");
    if (!partial && !values.placements) values.placements = ["lesson"];
    return { values };
};

// POST /api/admin/ads
export const admin_create = async (req, res) => {
    const { values, error } = readForm(req.body, { partial: false });
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        const ad = await adTable.create({ ...values, createdBy: req.user.id });
        return res.status(201).json({ success: true, message: "Ad saved", data: adminShape(ad) });
    } catch (e) {
        return serverError(res, e);
    }
};

// PATCH /api/admin/ads/:id
export const admin_update = async (req, res) => {
    const { values, error } = readForm(req.body, { partial: true });
    if (error) return res.status(400).json({ success: false, message: error });
    try {
        const ad = await adTable.findById(req.params.id);
        if (!ad) return res.status(404).json({ success: false, message: "Ad not found" });
        ad.set(values);
        if (ad.startsAt && ad.endsAt && ad.endsAt <= ad.startsAt) return res.status(400).json({ success: false, message: "The end date must be after the start date" });
        await ad.save();
        return res.json({ success: true, message: "Ad saved", data: adminShape(ad) });
    } catch (e) {
        return serverError(res, e);
    }
};

// DELETE /api/admin/ads/:id
export const admin_delete = async (req, res) => {
    try {
        const ad = await adTable.findByIdAndDelete(req.params.id);
        if (!ad) return res.status(404).json({ success: false, message: "Ad not found" });
        return res.json({ success: true, message: "Ad deleted" });
    } catch (error) {
        return serverError(res, error);
    }
};
