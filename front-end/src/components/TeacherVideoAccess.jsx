import { useState } from "react";
import { Link2, Loader2, MonitorDown, Upload } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { useT } from "../i18n/online.js";

// One teacher's lesson upload options, switched by an admin: may they upload videos, add video links, upload program installers?
// Shown on each teacher's card and profile. Saves as soon as a switch is tapped (the server enforces it).
const KINDS = [
    { key: "upload", label: "Upload video", text: "MP4 / WebM files from their computer", Icon: Upload, tone: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50" },
    { key: "link", label: "Video link", text: "YouTube, Vimeo, Google Drive or MP4 links", Icon: Link2, tone: "text-blue-600 bg-blue-50 dark:bg-blue-950/50" },
    { key: "programs", label: "Program installers", text: "Upload .exe, .msi, .dmg, .apk… for students to install", Icon: MonitorDown, tone: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50" }
];

const accessOf = (teacher) => {
    const saved = teacher.videoAccess ?? teacher.teacher?.videoAccess;
    return { upload: saved?.upload !== false, link: saved?.link !== false, programs: saved?.programs !== false };
};

const TeacherVideoAccess = ({ teacher, onChanged, className = "" }) => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [access, setAccess] = useState(() => accessOf(teacher));
    const [saving, setSaving] = useState(null);
    const [error, setError] = useState("");

    const change = async (kind, on) => {
        const before = access;
        setAccess({ ...access, [kind]: on });
        setSaving(kind);
        setError("");
        const res = await AdminRequest(`/teacher-videos/${teacher._id}`, { method: "PATCH", body: { [kind]: on } });
        setSaving(null);
        if (res.success) {
            setAccess(res.data.videoAccess);
            onChanged?.(res.data.videoAccess);
        } else {
            setAccess(before);
            setError(res.message);
        }
    };

    return (
        <div className={`rounded-2xl border border-gray-200/80 p-3 dark:border-gray-800 ${className}`}>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">{t("Lesson uploads")}</p>
            <ul className="space-y-2">
                {KINDS.map((k) => {
                    const on = access[k.key];
                    return (
                        <li key={k.key} className="flex items-center gap-3">
                            <span className={`grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg ${k.tone}`}><k.Icon className="h-4 w-4" /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-sm font-semibold text-gray-900 dark:text-white">{t(k.label)}</span>
                                <span className={`block truncate text-xs ${on ? "text-gray-500 dark:text-gray-400" : "text-rose-600 dark:text-rose-400"}`}>{on ? t(k.text) : t("Turned off for this teacher")}</span>
                            </span>
                            <button type="button" role="switch" aria-checked={on} aria-label={`${t(k.label)}: ${teacher.fullName}`} disabled={saving === k.key} onClick={() => change(k.key, !on)}
                                className={`relative h-6 w-11 flex-shrink-0 rounded-full transition disabled:opacity-60 ${on ? "bg-emerald-500" : "bg-gray-300 dark:bg-gray-700"}`}>
                                <span className={`absolute top-0.5 grid h-5 w-5 place-items-center rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`}>
                                    {saving === k.key && <Loader2 className="h-3 w-3 animate-spin text-gray-400" />}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
            {error && <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">{t(error)}</p>}
        </div>
    );
};

export default TeacherVideoAccess;
