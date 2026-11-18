// Which kinds of lesson video a teacher may add, set per teacher by an admin (Admin → Teacher videos).
// A teacher without a saved choice may do both; admins always may. Videos already in a lesson are kept, and a
// teacher can always remove them: the switch only stops adding a new upload or a new link.

export const videoAccessOf = (account) => {
    if (account?.role !== "teacher") return { upload: true, link: true, programs: true };
    const saved = account.teacher?.videoAccess || {};
    // programs: may they upload program installers as lesson materials (config/upload.js → mayUploadSoftware)
    return { upload: saved.upload !== false, link: saved.link !== false, programs: saved.programs !== false };
};

export const NO_UPLOAD = "An admin has turned off video uploads for your account. Ask an admin if you need them.";
export const NO_LINK = "An admin has turned off video links for your account. Ask an admin if you need them.";

// The lesson's link key ("youtube:abc"), to tell a new link from the one already saved
export const linkKey = (video) => (video?.id ? `${video.provider}:${video.id}` : "");

// Route guard placed before the video upload itself, so a blocked teacher's file is never saved
export const mayUploadVideo = (req, res, next) =>
    videoAccessOf(req.account).upload ? next() : res.status(403).json({ success: false, code: "VIDEO_UPLOAD_OFF", message: NO_UPLOAD });

// The lesson links in a self-paced course form that are new compared with the saved course (by lesson id)
export const newCourseLinks = (sections = [], savedSections = []) => {
    const saved = new Map(savedSections.flatMap((s) => s.lessons || []).map((l) => [l.id, linkKey(l.video)]));
    return sections.flatMap((s) => s.lessons || []).filter((l) => l.video?.id && linkKey(l.video) !== saved.get(l.id));
};
