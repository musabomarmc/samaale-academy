import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Ban, CheckCircle2, Clapperboard, Link2, Loader2, MonitorPlay, PlayCircle, Search, Upload, Users } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import Avatar from "../components/Avatar.jsx";
import { useT } from "../i18n/online.js";

// Admin → Teacher videos: which teachers may upload lesson videos and which may add video links.
// The server enforces it; videos already in a lesson stay until the teacher or an admin removes them.

// A teacher of both sides shows under Online and under Self-paced
const inSide = (x, program) => program === "all" || x.program === program || x.program === "both";

const PROGRAMS = [
    { key: "all", label: "All teachers", Icon: Users },
    { key: "online", label: "Online", Icon: MonitorPlay },
    { key: "offline", label: "Self-paced", Icon: PlayCircle }
];

const KINDS = [
    { key: "upload", label: "Upload video", text: "MP4 / WebM files from their computer", Icon: Upload, tone: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50" },
    { key: "link", label: "Video link", text: "YouTube, Vimeo, Google Drive or MP4 links", Icon: Link2, tone: "text-blue-600 bg-blue-50 dark:bg-blue-950/50" }
];

const Switch = ({ on, busy, onChange, label }) => (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={busy} onClick={() => onChange(!on)}
        className={`relative h-6 w-11 flex-shrink-0 rounded-full transition disabled:opacity-60 ${on ? "bg-emerald-500" : "bg-gray-300 dark:bg-gray-700"}`}>
        <span className={`absolute top-0.5 grid h-5 w-5 place-items-center rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`}>
            {busy && <Loader2 className="h-3 w-3 animate-spin text-gray-400" />}
        </span>
    </button>
);

const Stat = ({ Icon, label, value, tone }) => (
    <div className="flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
        <span>
            <span className="block text-2xl font-extrabold leading-none text-gray-900 dark:text-white">{value}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
        </span>
    </div>
);

const TeacherVideos = () => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [teachers, setTeachers] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState(null);
    const [program, setProgram] = useState("all");
    const [query, setQuery] = useState("");
    const [saving, setSaving] = useState({});   // "id:upload" → true

    useEffect(() => {
        let cancelled = false;
        AdminRequest("/teacher-videos", { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) setTeachers(res.data);
            else setError(res.message);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        return (teachers || []).filter((x) => inSide(x, program)
            && (!q || [x.fullName, x.email, x.employeeId].some((v) => String(v || "").toLowerCase().includes(q))));
    }, [teachers, program, query]);

    const inProgram = (teachers || []).filter((x) => inSide(x, program));
    const count = (kind) => inProgram.filter((x) => x.videoAccess[kind]).length;
    const blocked = inProgram.filter((x) => !x.videoAccess.upload && !x.videoAccess.link).length;

    const change = async (teacher, kind, on) => {
        const id = `${teacher._id}:${kind}`;
        setSaving((s) => ({ ...s, [id]: true }));
        setTeachers((list) => list.map((x) => (x._id === teacher._id ? { ...x, videoAccess: { ...x.videoAccess, [kind]: on } } : x)));
        const res = await AdminRequest(`/teacher-videos/${teacher._id}`, { method: "PATCH", body: { [kind]: on } });
        setSaving((s) => ({ ...s, [id]: false }));
        if (res.success) setTeachers((list) => list.map((x) => (x._id === teacher._id ? res.data : x)));
        else {
            setTeachers((list) => list.map((x) => (x._id === teacher._id ? teacher : x)));
            setMessage({ ok: false, text: res.message });
        }
    };

    if (error) return <Page><p className="rounded-2xl bg-red-50 p-6 text-red-700 dark:bg-red-950/30 dark:text-red-300">{t(error)}</p></Page>;
    if (!teachers) return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;

    return (
        <Page>
            <div>
                <Link to="/admin/dashboard" className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">{t("← Admin dashboard")}</Link>
                <h1 className="mt-1 flex items-center gap-3 text-3xl font-extrabold text-gray-900 dark:text-white"><Clapperboard className="h-7 w-7 text-violet-500" /> {t("Teacher videos")}</h1>
                <p className="mt-1 max-w-3xl text-gray-500 dark:text-gray-400">{t("Choose, teacher by teacher, who may upload lesson videos and who may add video links, for online and self-paced courses. Videos already in a lesson stay; the teacher just cannot add new ones.")}</p>
            </div>
            {message && <p role="status" className={`rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"}`}>{t(message.text)}</p>}

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat Icon={Users} label={t("Teachers")} value={inProgram.length} tone="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" />
                <Stat Icon={Upload} label={t("Can upload videos")} value={count("upload")} tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50" />
                <Stat Icon={Link2} label={t("Can add video links")} value={count("link")} tone="bg-blue-50 text-blue-600 dark:bg-blue-950/50" />
                <Stat Icon={Ban} label={t("No videos at all")} value={blocked} tone="bg-rose-50 text-rose-600 dark:bg-rose-950/50" />
            </div>

            <section className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                {/* filters */}
                <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
                    <div className="flex gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800" role="tablist">
                        {PROGRAMS.map((p) => (
                            <button key={p.key} type="button" role="tab" aria-selected={program === p.key} onClick={() => setProgram(p.key)}
                                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition sm:flex-none ${program === p.key ? "bg-white text-gray-900 shadow-sm dark:bg-gray-900 dark:text-white" : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"}`}>
                                <p.Icon className="h-4 w-4" /> {t(p.label)}
                            </button>
                        ))}
                    </div>
                    <label className="relative block sm:w-72">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search name, email or ID")} aria-label={t("Search teachers")}
                            className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-violet-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white" />
                    </label>
                </div>

                {/* the teachers */}
                {shown.length === 0 ? (
                    <div className="p-6"><EmptyState Icon={Users} title={teachers.length ? t("No teachers match") : t("No teachers yet")} text={teachers.length ? t("Try another name or group.") : t("Teachers appear here once they have an account.")} /></div>
                ) : (
                    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                        <li className="hidden grid-cols-[minmax(0,1fr)_9rem_9rem] gap-4 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-gray-400 md:grid">
                            <span>{t("Teacher")}</span>
                            {KINDS.map((k) => <span key={k.key} className="text-center">{t(k.label)}</span>)}
                        </li>
                        {shown.map((x) => {
                            const none = !x.videoAccess.upload && !x.videoAccess.link;
                            return (
                                <li key={x._id} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_9rem_9rem] md:items-center md:gap-4">
                                    <span className="flex min-w-0 items-center gap-3">
                                        <Avatar user={x} size="md" />
                                        <span className="min-w-0">
                                            <span className="flex flex-wrap items-center gap-1.5">
                                                <span className="truncate font-semibold text-gray-900 dark:text-white">{x.fullName}</span>
                                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${x.program === "both" ? "bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300" : x.program === "offline" ? "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"}`}>{x.program === "both" ? t("Online & self-paced") : x.program === "offline" ? t("Self-paced") : t("Online")}</span>
                                                {x.status === "suspended" && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase text-gray-500 dark:bg-gray-800">{t("Suspended")}</span>}
                                                {none && <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">{t("No videos")}</span>}
                                            </span>
                                            <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{[x.employeeId, x.email].filter(Boolean).join(" · ")}</span>
                                        </span>
                                    </span>
                                    <span className="flex flex-wrap gap-x-6 gap-y-2 pl-[3.25rem] md:contents">
                                        {KINDS.map((k) => (
                                            <span key={k.key} className="flex items-center gap-2 md:justify-center">
                                                <Switch on={x.videoAccess[k.key]} busy={saving[`${x._id}:${k.key}`]} onChange={(on) => change(x, k.key, on)} label={`${t(k.label)}: ${x.fullName}`} />
                                                <span className={`text-xs font-semibold md:hidden ${x.videoAccess[k.key] ? "text-gray-700 dark:text-gray-200" : "text-gray-400"}`}>{t(k.label)}</span>
                                                {x.videoAccess[k.key] && <CheckCircle2 className="hidden h-4 w-4 text-emerald-500 md:block" aria-hidden />}
                                            </span>
                                        ))}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>
        </Page>
    );
};

export default TeacherVideos;
