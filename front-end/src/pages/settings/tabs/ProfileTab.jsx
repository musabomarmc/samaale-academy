import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPen, LogOut, Trash2, Mail, AtSign, CalendarDays, Loader2, X } from 'lucide-react';
import { useApi } from "../../../context/api.context.jsx";
import Avatar from "../../../components/Avatar.jsx";
import StatusBadge from "../../../components/StatusBadge.jsx";
import { displayName, roleLabel } from "../../../utils/roles.js";
import { courses } from "../../Courses/courses.js";
import { useT, tr, formatDate } from "../../../i18n/online.js";

const Row = ({ label, value }) => {
    const t = useT();

    return (
        <div className="flex justify-between gap-4 py-2.5 border-b border-gray-100 dark:border-gray-800 last:border-0 text-sm">
            <dt className="text-gray-500 dark:text-gray-400">{t(label)}</dt>
            <dd className="text-gray-900 dark:text-gray-100 font-medium text-right break-words">{value ? t(value) : "—"}</dd>
        </div>
    );
};

// Role-specific facts shown under the profile card
const roleRows = (user) => {
    const s = user.student, tch = user.teacher, a = user.admin;
    if (user.role === "student" && s) return [
        ["Starting course", courses.find((course) => course.id === s.interest)?.courseName], ["Phone", user.phone], ["Country", user.country]
    ];
    if (user.role === "teacher" && tch) return [
        ["Headline", tch.specialization], ["Subjects", tch.courses?.join(", ")],
        ["Experience", tch.teachingExperience != null && tr("{{n}} years", { n: tch.teachingExperience })], ["Languages", tch.languages?.map((l) => tr(l)).join(", ")], ["Country", user.country]
    ];
    if (user.role === "admin" && a) return [
        ["Team", a.office], ["Position", a.position], ["Access level", a.accessLevel && tr({ standard: "Standard", elevated: "Elevated", super_admin: "Super Admin" }[a.accessLevel] || a.accessLevel)],
        ["Two-factor authentication", a.twoFactorEnabled ? "On" : "Off"], ["Backup email", a.backupEmail]
    ];
    return [];
};

const ProfileTab = () => {
    const t = useT();
    const { user, Logout, DeleteAccount, loading } = useApi();
    const navigate = useNavigate();
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    if (!user) return null;

    const signOut = () => {
        Logout();
        navigate("/");
    };

    const deleteAccount = async (e) => {
        e.preventDefault();
        setError("");
        const res = await DeleteAccount(user._id, password);
        if (res.success) navigate("/", { replace: true });
        else setError(res.message);
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <Avatar user={user} size="xl" />
                <div className="flex-1 min-w-0">
                    <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">{displayName(user)}</h2>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">{roleLabel(user)}</span>
                        <StatusBadge status={user.status} />
                    </div>
                    <div className="mt-3 space-y-1 text-sm text-gray-500 dark:text-gray-400">
                        <p className="flex items-center gap-2 break-all"><Mail size={15} className="flex-shrink-0" /> {user.email}</p>
                        {user.username && <p className="flex items-center gap-2"><AtSign size={15} /> {user.username}</p>}
                        {user.createdAt && <p className="flex items-center gap-2"><CalendarDays size={15} /> {t("Member since {{date}}", { date: formatDate(user.createdAt, { month: "long", year: true }) })}</p>}
                    </div>
                </div>
                <Link to="/edit-user" className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition">
                    <UserPen size={16} /> {t("Edit profile")}</Link>
            </div>

            {roleRows(user).length > 0 && (
                <dl className="rounded-2xl border border-gray-200 dark:border-gray-800 px-5">
                    {roleRows(user).map(([label, value]) => <Row key={label} label={label} value={value} />)}
                    <Row label={t("Phone")} value={user.phone} />
                    <Row label={t("Location")} value={[user.city, user.country].filter(Boolean).join(", ")} />
                </dl>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
                <button type="button" onClick={signOut}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                    <LogOut size={16} /> {t("Sign out")}</button>
            </div>

            <div className="rounded-2xl border border-red-200 dark:border-red-900/60 p-5">
                <h3 className="font-bold text-red-700 dark:text-red-400">{t("Delete account")}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{t("Permanently removes your account, your course progress and the files you uploaded. This cannot be undone.")}</p>
                <button type="button" onClick={() => setConfirmDelete(true)}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition">
                    <Trash2 size={16} /> {t("Delete my account")}</button>
            </div>

            {confirmDelete && (
                <div role="dialog" aria-modal="true" aria-labelledby="delete-title" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <form onSubmit={deleteAccount} className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-6 shadow-2xl">
                        <div className="flex items-start justify-between gap-4">
                            <h3 id="delete-title" className="text-lg font-bold text-gray-900 dark:text-white">{t("Delete your account?")}</h3>
                            <button type="button" onClick={() => { setConfirmDelete(false); setPassword(""); setError(""); }} aria-label={t("Close")} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{t("Enter your password to confirm. Everything linked to this account will be removed.")}</p>
                        <label htmlFor="delete-password" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mt-5 mb-1.5">{t("Password")}</label>
                        <input id="delete-password" type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-red-500" />
                        {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400 mt-2">{error}</p>}
                        <div className="flex justify-end gap-3 mt-6">
                            <button type="button" onClick={() => { setConfirmDelete(false); setPassword(""); setError(""); }}
                                className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-200">{t("Cancel")}</button>
                            <button type="submit" disabled={!password || loading}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-60">
                                {loading && <Loader2 size={16} className="animate-spin" />} {t("Delete permanently")}</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
};

export default ProfileTab;
