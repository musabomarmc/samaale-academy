// Search engines: /sitemap.xml lists the public pages, the catalog categories and every published live course; /robots.txt adds the sitemap's
// full address (from APP_URL) to front-end/public/robots.txt.
import fs from "fs";
import onlineCourseTable from "../models/onlineCourse.model.js";

const site = () => (process.env.APP_URL || "").replace(/\/$/, "");
// Catalog categories (front-end/src/offline/courses.js); the course players themselves need a sign-in
const CATEGORIES = ["programming", "design", "business"];
const PAGES = ["/", "/courses", "/online", "/online/courses", "/pricing", "/instructors", "/about", "/contact", "/need-help", "/privacy-policy", "/terms-of-use"];
const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

let cache = { at: 0, body: "" };

export const sitemap = async (req, res) => {
    try {
        if (Date.now() - cache.at > 60 * 60 * 1000) {
            const online = await onlineCourseTable.find({ published: true, "teachers.0": { $exists: true } }, "slug updatedAt").lean();
            const urls = [
                ...PAGES.map((path) => ({ path })),
                ...CATEGORIES.map((id) => ({ path: `/courses/${id}` })),
                ...online.map((c) => ({ path: `/online/courses/${c.slug}`, at: c.updatedAt }))
            ];
            const unique = [...new Map(urls.map((u) => [u.path, u])).values()];
            cache = {
                at: Date.now(),
                body: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${unique
                    .map((u) => `  <url><loc>${xml(site() + u.path)}</loc>${u.at ? `<lastmod>${new Date(u.at).toISOString().slice(0, 10)}</lastmod>` : ""}</url>`)
                    .join("\n")}\n</urlset>\n`
            };
        }
        res.set("Cache-Control", "public, max-age=3600").type("application/xml").send(cache.body);
    } catch (error) {
        console.error("Could not build the sitemap:", error.message);
        res.status(500).type("text/plain").send("Sitemap unavailable");
    }
};

export const robots = (robotsFile) => {
    let text = "";
    try { text = fs.readFileSync(robotsFile, "utf8"); } catch { text = "User-agent: *\nDisallow: /api/\n"; }
    return (req, res) => res.set("Cache-Control", "public, max-age=86400").type("text/plain")
        .send(site() ? `${text.trimEnd()}\n\nSitemap: ${site()}/sitemap.xml\n` : text);
};
