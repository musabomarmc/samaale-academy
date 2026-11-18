// Same rules as back-end/utils/videoLink.js (the server checks the link again when the lesson is saved)
// A lesson's video link (next to, or instead of, an uploaded video; the upload plays first when there are both).
// Returns { provider, id, hash? } or null when the link is not a video we can play:
//   youtube   youtube.com/watch?v=…, youtu.be/…, /shorts/…, /embed/…, /live/…
//   vimeo     vimeo.com/123, vimeo.com/123/abc (private), player.vimeo.com/video/123?h=abc
//   drive     drive.google.com/file/d/…/view (the file must be shared with "anyone with the link")
//   file      a direct https link to an .mp4 or .webm file
export const parseVideoLink = (raw) => {
    const text = String(raw || "").trim();
    if (!text) return null;
    let url;
    try { url = new URL(text); } catch { return null; }
    if (!["https:", "http:"].includes(url.protocol)) return null;
    const host = url.hostname.replace(/^www\.|^m\./, "");
    const clean = (id) => (/^[\w-]{6,64}$/.test(id || "") ? id : null);

    if (host === "youtu.be") return clean(url.pathname.slice(1)) ? { provider: "youtube", id: url.pathname.slice(1) } : null;
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
        const v = url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]+)/)?.[1];
        return clean(v) ? { provider: "youtube", id: v } : null;
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
        const m = url.pathname.match(/(?:\/video)?\/(\d+)(?:\/([\da-f]+))?/);
        if (!m) return null;
        const hash = url.searchParams.get("h") || m[2];
        return { provider: "vimeo", id: m[1], ...(hash && /^[\da-f]+$/.test(hash) && { hash }) };
    }
    if (host === "drive.google.com") {
        const id = url.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] || url.searchParams.get("id");
        return clean(id) ? { provider: "drive", id } : null;
    }
    if (url.protocol === "https:" && /\.(mp4|webm)$/i.test(url.pathname)) return { provider: "file", id: url.toString().slice(0, 500) };
    return null;
};

// The link as it was typed, for the form (rebuilt from what was saved)
export const videoLinkOf = (video) => {
    if (!video?.id) return "";
    if (video.provider === "youtube") return `https://www.youtube.com/watch?v=${video.id}`;
    if (video.provider === "vimeo") return `https://vimeo.com/${video.id}${video.hash ? `/${video.hash}` : ""}`;
    if (video.provider === "drive") return `https://drive.google.com/file/d/${video.id}/view`;
    return video.id;
};

export const VIDEO_LINK_HELP = "Paste a YouTube, Vimeo or Google Drive link, or a direct link to an MP4 / WebM file";
