import legalTable from "../models/legal.model.js";
import { LEGAL_DEFAULTS, LEGAL_SLUGS } from "../config/legalDefaults.js";
import { serverError } from "../utils/http.js";

const MAX_SECTIONS = 40;
const MAX_HEADING = 120;
const MAX_BODY = 8000;
const MAX_INTRO = 2000;


// The published document, or the built-in default (version 1) until an admin first publishes an edit
const current = async (slug) => {
    const saved = await legalTable.findOne({ slug }).populate("updatedBy", "fullName").lean();
    if (saved) {
        return {
            slug, title: saved.title, intro: saved.intro, sections: saved.sections,
            version: saved.version, publishedAt: saved.publishedAt, updatedBy: saved.updatedBy?.fullName || null, isDefault: false
        };
    }
    return { slug, ...LEGAL_DEFAULTS[slug], version: 1, updatedBy: null, isDefault: true };
};

const checkSlug = (req, res) => {
    if (LEGAL_SLUGS.includes(req.params.slug)) return true;
    res.status(404).json({ success: false, message: "Page not found" });
    return false;
};

// GET /api/public/legal/:slug
export const get_legal = async (req, res) => {
    if (!checkSlug(req, res)) return;
    try {
        const doc = await current(req.params.slug);
        delete doc.updatedBy; // the editor's name is for the admin screen only
        return res.json({ success: true, data: doc });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/admin/legal/:slug
export const get_legal_admin = async (req, res) => {
    if (!checkSlug(req, res)) return;
    try {
        return res.json({ success: true, data: await current(req.params.slug) });
    } catch (error) {
        return serverError(res, error);
    }
};

const clean = (value) => (typeof value === "string" ? value.replace(/\r\n/g, "\n").trim() : "");

// PUT /api/admin/legal/:slug   { title, intro, sections: [{ heading, body }] }
// Publishes a new version straight away.
export const update_legal = async (req, res) => {
    if (!checkSlug(req, res)) return;
    const title = clean(req.body.title);
    const intro = clean(req.body.intro);
    const sections = Array.isArray(req.body.sections)
        ? req.body.sections.map((s) => ({ heading: clean(s?.heading), body: clean(s?.body) }))
        : null;

    if (!title || title.length > MAX_HEADING) return res.status(400).json({ success: false, message: "Title is required (up to 120 characters)" });
    if (intro.length > MAX_INTRO) return res.status(400).json({ success: false, message: "The introduction is too long (up to 2000 characters)" });
    if (!sections || !sections.length) return res.status(400).json({ success: false, message: "Add at least one section" });
    if (sections.length > MAX_SECTIONS) return res.status(400).json({ success: false, message: `Up to ${MAX_SECTIONS} sections are allowed` });
    const bad = sections.findIndex((s) => !s.heading || !s.body || s.heading.length > MAX_HEADING || s.body.length > MAX_BODY);
    if (bad !== -1) {
        return res.status(400).json({ success: false, message: `Section ${bad + 1} needs a heading (up to 120 characters) and text (up to 8000 characters)` });
    }

    try {
        const existing = await legalTable.findOne({ slug: req.params.slug });
        const version = existing ? existing.version + 1 : 2; // the built-in default counts as version 1
        await legalTable.findOneAndUpdate(
            { slug: req.params.slug },
            { title, intro, sections, version, publishedAt: new Date(), updatedBy: req.user.id },
            { upsert: true, runValidators: true }
        );
        return res.json({ success: true, message: `Published version ${version}`, data: await current(req.params.slug) });
    } catch (error) {
        return serverError(res, error);
    }
};
