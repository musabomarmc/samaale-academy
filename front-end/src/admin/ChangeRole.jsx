import { useState } from "react";
import { GraduationCap, Layers, Loader2, MonitorPlay, PlayCircle, ShieldCheck, UserCog } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { Modal, modalActions, primaryButton, secondaryButton } from "../online/teachingKit.jsx";
import { displayName, teacherProgram } from "../utils/roles.js";
import { useT } from "../i18n/online.js";

// Each choice: the role, and for teachers which side they teach
const CHOICES = [
    { key: "student", role: "student", Icon: GraduationCap, title: "Student", text: "Takes courses and online classes.", tone: "text-blue-600 bg-blue-50 dark:bg-blue-950/50" },
    { key: "teacher-online", role: "teacher", program: "online", Icon: MonitorPlay, title: "Online teacher", text: "Teaches live online courses: lessons, attendance and students.", tone: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50" },
    { key: "teacher-offline", role: "teacher", program: "offline", Icon: PlayCircle, title: "Offline teacher", text: "Creates self-paced courses and uploads their videos.", tone: "text-violet-600 bg-violet-50 dark:bg-violet-950/50" },
    { key: "teacher-both", role: "teacher", program: "both", Icon: Layers, title: "Online & offline teacher", text: "Does both: live online courses and self-paced courses. Paid only for the online teaching.", tone: "text-teal-600 bg-teal-50 dark:bg-teal-950/50" },
    { key: "admin", role: "admin", Icon: ShieldCheck, title: "Admin", text: "Runs the academy. Signs in with a code emailed to them.", tone: "text-rose-600 bg-rose-50 dark:bg-rose-950/50", superOnly: true }
];
const LEVELS = [["standard", "Standard", "Approvals, users, courses and students"], ["elevated", "Elevated", "Also teachers, payments and settings"], ["super_admin", "Super Admin", "Everything, including other admins"]];
const choiceOf = (u) => (u.role === "teacher" ? `teacher-${teacherProgram(u)}` : u.role);
// Does this choice teach online courses (and so keep the online courses they teach)?
const online = (key) => key === "teacher-online" || key === "teacher-both";

// Admins: change a user's role (making or changing an admin is for super admins)
const ChangeRole = ({ user, isSuperAdmin, onClose, onChanged }) => {
    const t = useT();
    const { AdminRequest } = useApi();
    const current = choiceOf(user);
    const [pick, setPick] = useState(current);
    const [level, setLevel] = useState(user.admin?.accessLevel || "standard");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const choice = CHOICES.find((c) => c.key === pick);
    const unchanged = pick === current && (pick !== "admin" || level === (user.admin?.accessLevel || "standard"));

    const save = async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        // an admin who stays an admin only changes level
        const res = pick === "admin" && current === "admin"
            ? await AdminRequest(`/users/${user._id}/access-level`, { method: "PATCH", body: { accessLevel: level } })
            : await AdminRequest(`/users/${user._id}/role`, { method: "PATCH", body: { role: choice.role, program: choice.program, accessLevel: level } });
        setBusy(false);
        if (res.success) onChanged(res);
        else setError(res.message);
    };

    return (
        <Modal title={t("Change role")} subtitle={displayName(user)} Icon={UserCog} onClose={onClose}>
            <form onSubmit={save} className="space-y-4">
                <div className="flex items-center gap-3 rounded-2xl bg-gray-50 p-3 dark:bg-gray-800/50">
                    <Avatar user={user} size="md" />
                    <div className="min-w-0">
                        <p className="truncate font-semibold text-gray-900 dark:text-white">{displayName(user)}</p>
                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">{user.email} · {t("now")}: {t(CHOICES.find((c) => c.key === current)?.title || user.role)}</p>
                    </div>
                </div>

                <div role="radiogroup" aria-label={t("New role")} className="grid gap-2 sm:grid-cols-2">
                    {CHOICES.map((c) => {
                        const locked = c.superOnly && !isSuperAdmin;
                        const on = pick === c.key;
                        return (
                            <button key={c.key} type="button" role="radio" aria-checked={on} disabled={locked} onClick={() => setPick(c.key)}
                                className={`relative flex items-start gap-3 rounded-2xl border p-3.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${on
                                    ? "border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/20 dark:border-blue-600 dark:bg-blue-950/30"
                                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/60"}`}>
                                <span className={`grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl ${c.tone}`}><c.Icon className="h-5 w-5" /></span>
                                <span className="min-w-0">
                                    <span className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                                        {t(c.title)}{c.key === current && <span className="rounded-full bg-gray-200 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">{t("current")}</span>}
                                    </span>
                                    <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">{locked ? t("Only a super admin can make admins.") : t(c.text)}</span>
                                </span>
                            </button>
                        );
                    })}
                </div>

                {pick === "admin" && (
                    <div>
                        <p className="mb-2 text-[13px] font-semibold text-gray-700 dark:text-gray-300">{t("Access level")}</p>
                        <div className="grid gap-2 sm:grid-cols-3">
                            {LEVELS.map(([key, label, hint]) => (
                                <button key={key} type="button" aria-pressed={level === key} onClick={() => setLevel(key)}
                                    className={`rounded-xl border p-2.5 text-left transition ${level === key ? "border-rose-500 bg-rose-50/60 dark:border-rose-700 dark:bg-rose-950/30" : "border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/60"}`}>
                                    <span className="block text-sm font-bold text-gray-900 dark:text-white">{t(label)}</span>
                                    <span className="block text-[11px] text-gray-500 dark:text-gray-400">{t(hint)}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {!unchanged && (
                    <ul className="space-y-1.5 rounded-2xl bg-amber-50 p-3.5 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                        {!(pick === "admin" && current === "admin") && <li>• {t("They are signed out on every device and sign in again with the new role. They are told by email and notification.")}</li>}
                        {online(current) && !online(pick) && <li>• {t("They are removed from the online courses and teams they teach.")}</li>}
                        {pick.startsWith("teacher") && !current.startsWith("teacher") && <li>• {t("They get an employee ID. Assign their courses on the Teachers page.")}</li>}
                        {pick === "teacher-both" && <li>• {t("They keep everything from both sides. Only their online teaching is paid through the system.")}</li>}
                        <li>• {t("Their courses, progress, payments and certificates are kept.")}</li>
                    </ul>
                )}

                {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button type="submit" disabled={busy || unchanged} className={primaryButton}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCog className="h-4 w-4" />} {t("Change role")}</button>
                </div>
            </form>
        </Modal>
    );
};

export default ChangeRole;
