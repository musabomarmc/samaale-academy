/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState } from "react";
import { AppWindow, Check, Copy, Download, ExternalLink, Eye, X, FileArchive, FileText, FolderUp, Image, Link2, Loader2, MonitorDown, Music, Palette, Plus, ShieldCheck, Trash2, Upload } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { zipFolder } from "../utils/zipFolder.js";
import { OFFICE_KINDS, officeKindOf, officeSupported, renderOffice } from "../utils/officeViewer.js";
import { inputClass } from "./onlineKit.jsx";
import { fileSize, lessonFileUrl, uploadWithProgress } from "./teachingKit.jsx";
import { useT } from "../i18n/online.js";

// Lesson materials: documents, pictures, archives, design files, audio, links, and programs students install on their own device.
// The server checks every type again (config/upload.js MATERIAL_TYPES).
export const MATERIAL_ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.odp,.ods,.txt,.csv,.jpg,.jpeg,.png,.webp,.gif,.zip,.rar,.7z,.psd,.ai,.fig,.xd,.mp3";
// Installers: admins, and teachers unless an admin turned it off for them (a program runs with full access on the student's computer)
export const SOFTWARE_ACCEPT = ".exe,.msi,.dmg,.pkg,.apk,.deb,.appimage";

const KIND_BY_EXT = {
    image: ["jpg", "jpeg", "png", "webp", "gif"],
    archive: ["zip", "rar", "7z"],
    design: ["psd", "ai", "fig", "xd"],
    audio: ["mp3"],
    software: SOFTWARE_ACCEPT.replace(/\./g, "").split(",")
};
const kindOfName = (name = "") => {
    const ext = name.split(".").pop().toLowerCase();
    return Object.keys(KIND_BY_EXT).find((kind) => KIND_BY_EXT[kind].includes(ext)) || "document";
};

// What a material is: lessons saved before materials had a kind are worked out from the file name
const materialKind = (r) => (r.file ? kindOfName(r.file.filename) : r.kind === "software" ? "software" : "link");

const KINDS = {
    document: { Icon: FileText, tone: "bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400", label: "Document" },
    image: { Icon: Image, tone: "bg-pink-50 text-pink-600 dark:bg-pink-950/50 dark:text-pink-400", label: "Picture" },
    archive: { Icon: FileArchive, tone: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400", label: "ZIP file" },
    design: { Icon: Palette, tone: "bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400", label: "Design file" },
    audio: { Icon: Music, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400", label: "Audio" },
    software: { Icon: AppWindow, tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400", label: "Program" },
    link: { Icon: Link2, tone: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300", label: "Link" }
};

const PLATFORMS = [
    ["any", "Any device"], ["windows", "Windows"], ["mac", "Mac"], ["linux", "Linux"], ["android", "Android"], ["ios", "iPhone / iPad"]
];
const platformLabel = (value) => (PLATFORMS.find(([v]) => v === value) || PLATFORMS[0])[1];

const KindIcon = ({ kind, className = "p-2" }) => {
    const { Icon, tone } = KINDS[kind] || KINDS.document;
    return <span className={`flex-shrink-0 rounded-xl ${tone} ${className}`}><Icon className="h-5 w-5" /></span>;
};

// ---------- teacher / admin: the rows in the lesson editor ----------

// May this account upload program installers? (the server checks again: config/upload.js → mayUploadSoftware)
export const canUploadPrograms = (user) => user?.role === "admin" || (user?.role === "teacher" && user.videoAccess?.programs !== false);

// A new material row for an uploaded file (the server's answer)
export const materialFromUpload = (f) => ({ label: f.originalName.replace(/.[^.]+$/, "").slice(0, 80), kind: f.kind, file: f, ...(f.kind === "software" && { platform: "any", note: "" }) });

/**
 * Upload file · Upload folder · Upload program: each uploads straight away to uploadUrl (the "file" field).
 * A folder is packed into one .zip in the browser first (utils/zipFolder.js), keeping its sub-folders.
 * onUploaded(file) gets the server's description of the stored file.
 */
export const MaterialUploadButtons = ({ uploadUrl, onUploaded, onError, buttonClass }) => {
    const t = useT();
    const { user } = useApi();
    const programs = canUploadPrograms(user);
    const fileInput = useRef(null);
    const folderInput = useRef(null);
    const programInput = useRef(null);
    const [status, setStatus] = useState(null);   // { stage: "zip" | "upload", percent }
    const busy = status !== null;
    const css = buttonClass || pill;

    const send = async (file) => {
        setStatus({ stage: "upload", percent: 0 });
        const form = new FormData();
        form.append("file", file);
        const res = await uploadWithProgress(uploadUrl, form, (percent) => setStatus({ stage: "upload", percent }));
        setStatus(null);
        if (res.success) onUploaded(res.data);
        else onError?.(res.message);
    };
    const pickFile = (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) send(file);
    };
    const pickFolder = async (e) => {
        const files = [...(e.target.files || [])];
        e.target.value = "";
        if (!files.length) return;
        setStatus({ stage: "zip", percent: 0 });
        try {
            const zip = await zipFolder(files, (percent) => setStatus({ stage: "zip", percent }));
            await send(zip);
        } catch (error) {
            setStatus(null);
            onError?.(t(error.message));
        }
    };

    return (
        <span className="inline-flex flex-wrap items-center gap-1.5">
            <input ref={fileInput} type="file" accept={programs ? `${MATERIAL_ACCEPT},${SOFTWARE_ACCEPT}` : MATERIAL_ACCEPT} onChange={pickFile} className="hidden" aria-label={t("Upload file")} />
            <input ref={folderInput} type="file" webkitdirectory="" directory="" multiple onChange={pickFolder} className="hidden" aria-label={t("Upload folder")} />
            {programs && <input ref={programInput} type="file" accept={SOFTWARE_ACCEPT} onChange={pickFile} className="hidden" aria-label={t("Upload program")} />}
            {busy ? (
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {status.stage === "zip" ? t("Preparing folder… {{percent}}%", { percent: status.percent }) : t("Uploading… {{percent}}%", { percent: status.percent })}
                    <span className="inline-block h-1.5 w-20 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"><span className={`block h-full transition-all ${status.stage === "zip" ? "bg-amber-500" : "bg-blue-600"}`} style={{ width: `${status.percent}%` }} /></span>
                </span>
            ) : (
                <>
                    <button type="button" onClick={() => fileInput.current?.click()} className={css}><Upload className="h-3.5 w-3.5" /> {t("Upload file")}</button>
                    <button type="button" onClick={() => folderInput.current?.click()} className={css} title={t("The folder is sent as one ZIP file, with its sub-folders")}><FolderUp className="h-3.5 w-3.5" /> {t("Upload folder")}</button>
                    {programs && <button type="button" onClick={() => programInput.current?.click()} className={css} title={t("Installers: .exe, .msi, .dmg, .pkg, .apk, .deb, .AppImage")}><MonitorDown className="h-3.5 w-3.5" /> {t("Upload program")}</button>}
                </>
            )}
        </span>
    );
};

const pill = "inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800";

// Upload file (opens the file picker: documents, slides, pictures, ZIP, design files; installers for admins), Add link, Add program.
// uploadUrl = where the file is sent ("file" field). onChange gets the new list, or (after an upload) an updater function,
// so edits made while a large file uploads are kept.
export const MaterialsPanel = ({ resources, onChange, uploadUrl, onError }) => {
    const t = useT();
    const { user } = useApi();
    const full = resources.length >= 20;
    return (
        <div className="space-y-2.5">
            {resources.length > 0 && <MaterialsEditorList resources={resources} onChange={onChange} />}
            {!full && (
                <div className="flex flex-wrap items-center gap-1.5">
                    <MaterialUploadButtons uploadUrl={uploadUrl} onError={onError} onUploaded={(f) => onChange((list) => [...list, materialFromUpload(f)])} />
                    <button type="button" onClick={() => onChange([...resources, { label: "", url: "" }])} className={pill}><Link2 className="h-3.5 w-3.5" /> {t("Add link")}</button>
                    <button type="button" onClick={() => onChange([...resources, { label: "", url: "", kind: "software", platform: "any", note: "" }])} className={pill}><Plus className="h-3.5 w-3.5" /><AppWindow className="h-3.5 w-3.5" /> {t("Program link")}</button>
                </div>
            )}
            <p className="text-[11px] text-gray-400">{canUploadPrograms(user)
                ? t("Files up to 4 GB: documents, pictures, ZIP, design files and program installers. A folder is sent as one ZIP.")
                : t("Files up to 4 GB: documents, pictures, ZIP and design files. A folder is sent as one ZIP. Add programs with their official download link.")}</p>
        </div>
    );
};

export const MaterialsEditorList = ({ resources, onChange }) => {
    const t = useT();
    const update = (i, patch) => onChange(resources.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    return (
        <ul className="space-y-2">
            {resources.map((r, i) => {
                const kind = materialKind(r);
                return (
                    <li key={i} className={`rounded-xl ${kind === "software" ? "border border-indigo-200 bg-indigo-50/40 p-2.5 dark:border-indigo-900/60 dark:bg-indigo-950/20" : ""}`}>
                        <div className="grid items-center gap-2 sm:grid-cols-[auto_1fr_2fr_auto]">
                            <KindIcon kind={kind} className="hidden p-1.5 sm:block" />
                            <input value={r.label} onChange={(e) => update(i, { label: e.target.value })} placeholder={kind === "software" ? t("Program name, e.g. Adobe Photoshop") : t("Name, e.g. Slides")} aria-label={t("Material {{v0}} name", { v0: i + 1 })} className={inputClass} />
                            {r.file ? (
                                <span className="flex min-w-0 items-center gap-2 rounded-xl bg-gray-50 px-3.5 py-2.5 text-sm text-gray-700 dark:bg-gray-800/60 dark:text-gray-300">
                                    <span className="truncate">{r.file.originalName}</span> <span className="ml-auto flex-shrink-0 text-xs text-gray-400">{fileSize(r.file.size)}</span>
                                </span>
                            ) : <input type="url" value={r.url} onChange={(e) => update(i, { url: e.target.value })} placeholder={kind === "software" ? t("Official download page, https://…") : t("https://…")} aria-label={t("Material {{v0}} link", { v0: i + 1 })} className={inputClass} />}
                            <button type="button" onClick={() => onChange(resources.filter((_, j) => j !== i))} aria-label={t("Remove material")} className="justify-self-end rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
                        </div>
                        {kind === "software" && (
                            <div className="mt-2 grid gap-2 sm:grid-cols-[12rem_1fr] sm:pl-11">
                                <select value={r.platform || "any"} onChange={(e) => update(i, { platform: e.target.value })} aria-label={t("Device")} className={inputClass}>
                                    {PLATFORMS.map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
                                </select>
                                <textarea rows={2} maxLength={600} value={r.note || ""} onChange={(e) => update(i, { note: e.target.value })} placeholder={t("How to install, licence or system needs (optional)")} aria-label={t("Install notes")} className={inputClass} />
                            </div>
                        )}
                    </li>
                );
            })}
        </ul>
    );
};

// ---------- student: the Materials tab in the classroom ----------

// Download link for an uploaded file (pictures and PDFs open in the browser otherwise)
const downloadUrl = (file) => `${lessonFileUrl(file)}?download=1`;

const Checksum = ({ value }) => {
    const t = useT();
    const [copied, setCopied] = useState(false);
    if (!value) return null;
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch { /* clipboard blocked */ }
    };
    return (
        <button type="button" onClick={copy} title={value} className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-gray-100 px-2 py-1 font-mono text-[11px] text-gray-500 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700">
            <ShieldCheck className="h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
            <span className="truncate">SHA-256 {value.slice(0, 16)}…</span>
            {copied ? <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 flex-shrink-0" />}
            <span className="sr-only">{copied ? t("Copied") : t("Copy")}</span>
        </button>
    );
};

const ProgramCard = ({ r }) => {
    const t = useT();
    return (
        <li className="flex flex-col gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/70 to-white p-4 sm:flex-row sm:items-start dark:border-indigo-900/60 dark:from-indigo-950/30 dark:to-gray-900">
            <KindIcon kind="software" className="p-2.5" />
            <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-bold text-gray-900 dark:text-white">
                    {r.label}
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200 dark:bg-gray-900 dark:text-indigo-300 dark:ring-indigo-800">{t(platformLabel(r.platform))}</span>
                </p>
                {r.file && <p className="mt-0.5 truncate text-xs text-gray-500">{r.file.originalName} · {fileSize(r.file.size)}</p>}
                {r.note && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-600 dark:text-gray-300">{r.note}</p>}
                {r.file && <Checksum value={r.file.sha256} />}
            </div>
            {r.file ? (
                <a href={downloadUrl(r.file)} className="inline-flex flex-shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">
                    <MonitorDown className="h-4 w-4" /> {t("Download installer")}
                </a>
            ) : (
                <a href={r.url} target="_blank" rel="noreferrer noopener" className="inline-flex flex-shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">
                    <ExternalLink className="h-4 w-4" /> {t("Get it from the official site")}
                </a>
            )}
        </li>
    );
};

// Files a browser can show: PDFs, pictures, audio and plain text open in the viewer below. Word, PowerPoint, Excel,
// ZIP and design files can only be downloaded (showing them would mean sending private files to an outside service).
const PREVIEW = { pdf: "pdf", jpg: "image", jpeg: "image", png: "image", webp: "image", gif: "image", mp3: "audio", txt: "text", csv: "text" };
// Word, Excel and PowerPoint files (.docx / .xlsx / .pptx) are read in the page too (utils/officeViewer.js)
const previewOf = (file) => {
    if (!file) return null;
    if (officeKindOf(file.filename)) return officeSupported() ? "office" : null;
    return PREVIEW[String(file.filename || "").split(".").pop().toLowerCase()] || null;
};

// The file opened inside the page, with "Open in a new tab" and "Download"
const MaterialViewer = ({ r, onClose }) => {
    const t = useT();
    const href = lessonFileUrl(r.file);
    const type = previewOf(r.file);
    const [text, setText] = useState(null);
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = overflow;
        };
    }, [onClose]);
    // Word / Excel / PowerPoint: fetched, read in the browser and shown as page elements
    const office = useRef(null);
    const [officeState, setOfficeState] = useState("loading");   // loading | ready | failed
    useEffect(() => {
        if (type !== "office") return;
        let cancelled = false, cleanup = null;
        fetch(href, { credentials: "include" })
            .then((res) => { if (!res.ok) throw new Error(String(res.status)); return res.arrayBuffer(); })
            .then((buffer) => renderOffice(buffer, officeKindOf(r.file.filename)))
            .then((result) => {
                if (cancelled) return result.cleanup();
                cleanup = result.cleanup;
                office.current?.replaceChildren(result.node);
                setOfficeState("ready");
            })
            .catch(() => !cancelled && setOfficeState("failed"));
        return () => { cancelled = true; cleanup?.(); };
    }, [href, type, r.file.filename]);

    useEffect(() => {
        if (type !== "text") return;
        let cancelled = false;
        fetch(href, { credentials: "include" }).then((res) => res.text()).then((body) => !cancelled && setText(body)).catch(() => !cancelled && setText(""));
        return () => { cancelled = true; };
    }, [href, type]);

    return (
        <div className="fixed inset-0 z-[70] flex flex-col bg-slate-950/85 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={r.label} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="flex items-center gap-3 px-4 py-3 text-white sm:px-6">
                <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{r.label}</span>
                    <span className="block truncate text-xs text-slate-400">{r.file.originalName} · {fileSize(r.file.size)}</span>
                </span>
                <a href={href} target="_blank" rel="noreferrer noopener" className="hidden items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20 sm:inline-flex"><ExternalLink className="h-4 w-4" /> {t("New tab")}</a>
                <a href={downloadUrl(r.file)} className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold hover:bg-blue-500"><Download className="h-4 w-4" /> {t("Download")}</a>
                <button type="button" onClick={onClose} aria-label={t("Close")} className="rounded-xl p-2 hover:bg-white/10"><X className="h-5 w-5" /></button>
            </div>
            <div className="min-h-0 flex-1 px-2 pb-2 sm:px-6 sm:pb-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
                {type === "pdf" && <iframe src={href} title={r.label} className="h-full w-full rounded-xl bg-white" />}
                {type === "image" && <div className="flex h-full items-center justify-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><img src={href} alt={r.label} className="max-h-full max-w-full rounded-xl object-contain shadow-2xl" /></div>}
                {type === "audio" && <div className="flex h-full items-center justify-center"><audio src={href} controls autoPlay className="w-full max-w-xl" /></div>}
                {type === "office" && (
                    <div className="relative h-full overflow-auto rounded-xl bg-white p-5 text-gray-800 sm:p-8">
                        {officeState === "loading" && <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-gray-500"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /> {t("Opening the {{kind}} file…", { kind: OFFICE_KINDS[officeKindOf(r.file.filename)] })}</div>}
                        {officeState === "failed" && (
                            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                                <p className="text-gray-600">{t("This file could not be shown here. Download it to open it in its own program.")}</p>
                                <a href={downloadUrl(r.file)} className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"><Download className="h-4 w-4" /> {t("Download")}</a>
                            </div>
                        )}
                        <div ref={office} className={officeState === "ready" ? "" : "hidden"} />
                    </div>
                )}
                {type === "text" && (
                    text === null ? <div className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-slate-400" /></div>
                        : <pre className="h-full overflow-auto whitespace-pre-wrap rounded-xl bg-white p-5 font-mono text-sm text-gray-800 dark:bg-gray-900 dark:text-gray-100">{text}</pre>
                )}
            </div>
        </div>
    );
};

const FileCard = ({ r }) => {
    const t = useT();
    const kind = materialKind(r);
    const href = r.file ? lessonFileUrl(r.file) : r.url;
    const preview = previewOf(r.file);
    const [viewing, setViewing] = useState(false);
    const pill = "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition";

    // Clicking the file itself: open it (in the page) when the browser can show it, otherwise download it
    const main = r.file
        ? (preview
            ? { as: "button", props: { type: "button", onClick: () => setViewing(true) } }
            : { as: "a", props: { href: downloadUrl(r.file) } })
        : { as: "a", props: { href, target: "_blank", rel: "noreferrer noopener" } };
    const Main = main.as;

    return (
        <li className="group overflow-hidden rounded-2xl border border-gray-200 transition hover:border-blue-300 hover:bg-blue-50/50 dark:border-gray-800 dark:hover:border-blue-800 dark:hover:bg-blue-950/20">
            {kind === "image" && (
                <button type="button" onClick={() => setViewing(true)} className="block aspect-video w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                    <img src={href} alt={r.label} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                </button>
            )}
            <div className="flex items-center gap-3 p-3">
                <KindIcon kind={kind} />
                <Main {...main.props} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{r.label}</span>
                    <span className="block truncate text-xs text-gray-500">{r.file ? `${r.file.originalName} · ${fileSize(r.file.size)}` : t(KINDS[kind].label)}</span>
                </Main>
                {!r.file && <ExternalLink className="mr-2 h-4 w-4 text-gray-400 group-hover:text-blue-600" />}
            </div>
            {r.file && (
                <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 px-3 py-2 dark:border-gray-800">
                    {preview && <button type="button" onClick={() => setViewing(true)} className={`${pill} bg-blue-600 text-white hover:bg-blue-700`}><Eye className="h-3.5 w-3.5" /> {t("Open")}</button>}
                    <a href={downloadUrl(r.file)} className={`${pill} border border-gray-200 text-gray-700 hover:border-blue-300 hover:text-blue-700 dark:border-gray-700 dark:text-gray-200`}><Download className="h-3.5 w-3.5" /> {t("Download")}</a>
                    {!preview && <span className="text-[11px] text-gray-400">{t("Opens in its own program after download")}</span>}
                </div>
            )}
            {viewing && <MaterialViewer r={r} onClose={() => setViewing(false)} />}
        </li>
    );
};

/**
 * The lesson's documents (uploaded PDF, Word, PowerPoint, Excel, text files) as "Open document" buttons. PDFs and text
 * open in the reader above; other documents download and open in their own program. Nothing is shown when the lesson
 * has no document, so there is never an empty or broken button.
 */
export const LessonDocuments = ({ resources, className = "" }) => {
    const t = useT();
    const [viewing, setViewing] = useState(null);
    const docs = (resources || []).filter((r) => r.file && materialKind(r) === "document");
    if (!docs.length) return null;
    const pill = "inline-flex max-w-full items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-700";
    return (
        <span className={`flex flex-wrap gap-2 ${className}`}>
            {docs.map((r) => {
                const label = docs.length === 1 ? t("Open document") : r.label;
                return previewOf(r.file)
                    ? <button key={r.file.filename} type="button" onClick={() => setViewing(r)} title={r.file.originalName} className={pill}><FileText className="h-4 w-4 flex-shrink-0" /> <span className="truncate">{label}</span></button>
                    : <a key={r.file.filename} href={downloadUrl(r.file)} title={t("{{name}} opens in its own program after download", { name: r.file.originalName })} className={pill}><Download className="h-4 w-4 flex-shrink-0" /> <span className="truncate">{label}</span></a>;
            })}
            {viewing && <MaterialViewer r={viewing} onClose={() => setViewing(null)} />}
        </span>
    );
};

export const StudentMaterials = ({ resources }) => {
    const t = useT();
    const programs = resources.filter((r) => materialKind(r) === "software");
    const files = resources.filter((r) => materialKind(r) !== "software");
    return (
        <div className="space-y-6">
            {programs.length > 0 && (
                <section>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">{t("Programs to install")}</h3>
                    <p className="mb-3 mt-0.5 text-xs text-gray-500 dark:text-gray-400">{t("Install only programs from your lessons or the official website. Paid programs need their own licence.")}</p>
                    <ul className="space-y-3">{programs.map((r, i) => <ProgramCard key={r.file?.filename || r.url || i} r={r} />)}</ul>
                </section>
            )}
            {files.length > 0 && (
                <section>
                    {programs.length > 0 && <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">{t("Files and links")}</h3>}
                    <ul className="grid gap-3 sm:grid-cols-2">{files.map((r, i) => <FileCard key={r.file?.filename || r.url || i} r={r} />)}</ul>
                </section>
            )}
        </div>
    );
};
