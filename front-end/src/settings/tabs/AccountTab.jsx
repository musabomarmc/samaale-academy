import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronRight, Eye, EyeOff, KeyRound, Loader2, LogOut, Trash2, UserPen, X } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { useT } from "../../i18n/online.js";

const Row = ({ to, onClick, Icon, title, text, tone }) => {
    const inner = (
        <>
            <span className={`grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1 text-left">
                <span className="block text-sm font-semibold text-gray-900 dark:text-white">{title}</span>
                <span className="block text-xs text-gray-500 dark:text-gray-400">{text}</span>
            </span>
            <ChevronRight className="h-4 w-4 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-gray-600" />
        </>
    );
    const className = "group flex w-full items-center gap-4 px-4 py-3.5 transition hover:bg-gray-50 dark:hover:bg-gray-800/60";
    return to ? <Link to={to} className={className}>{inner}</Link> : <button type="button" onClick={onClick} className={className}>{inner}</button>;
};

// Teachers (and admins who teach): show or hide their photo and details on the public website
const PublicProfileCard = () => {
    const t = useT();
    const { user, SetPublicProfile } = useApi();
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);
    const shown = user?.privacy?.publicProfile !== false;

    const toggle = async () => {
        setBusy(true);
        const res = await SetPublicProfile(!shown);
        setBusy(false);
        setMessage({ ok: res.success, text: res.message });
    };

    return (
        <section className="rounded-2xl border border-gray-200 p-4 dark:border-gray-800 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-3">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${shown ? "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400" : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"}`}>
                        {shown ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
                    </span>
                    <div>
                        <h3 className="flex flex-wrap items-center gap-2 font-bold text-gray-900 dark:text-white">{t("Public profile")}
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${shown ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"}`}>{shown ? t("Shown") : t("Hidden")}</span>
                        </h3>
                        <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                            {shown
                                ? t("Your photo, name and teaching details are shown on the public website: the instructors page, the home page and your course pages.")
                                : t("Your photo and details are hidden from the public website. Your courses show Samaale Academy as the teacher. Your own students still see who teaches them.")}
                        </p>
                    </div>
                </div>
                <button type="button" role="switch" aria-checked={shown} disabled={busy} onClick={toggle}
                    className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50 ${shown ? "border border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800" : "bg-blue-600 text-white hover:bg-blue-700"}`}>
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />} {shown ? t("Hide my profile") : t("Show my profile")}
                </button>
            </div>
            {message && <p role="status" className={`mt-3 text-sm ${message.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>{t(message.text)}</p>}
        </section>
    );
};

// Settings → Account: edit details and password, sign out, delete the account
const AccountTab = () => {
    const t = useT();
    const { user, Logout, DeleteAccount, loading } = useApi();
    const navigate = useNavigate();
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    if (!user) return null;

    const close = () => { setConfirmDelete(false); setPassword(""); setError(""); };
    const deleteAccount = async (e) => {
        e.preventDefault();
        setError("");
        const res = await DeleteAccount(user._id, password);
        if (res.success) navigate("/", { replace: true });
        else setError(res.message);
    };

    return (
        <div className="space-y-8">
            {["teacher", "admin"].includes(user.role) && <PublicProfileCard />}
            <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
                <Row to="/edit-user" Icon={UserPen} tone="bg-blue-50 text-blue-600 dark:bg-blue-950/50" title={t("Edit profile")} text={t("Name, photo, phone and address")} />
                <Row to="/edit-user#security" Icon={KeyRound} tone="bg-amber-50 text-amber-600 dark:bg-amber-950/50" title={t("Change password")} text={t("Use a strong password you don't use elsewhere")} />
                <Row onClick={() => { Logout(); navigate("/"); }} Icon={LogOut} tone="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" title={t("Sign out")} text={t("Sign out on this device")} />
            </div>

            <div className="rounded-2xl border border-red-200 bg-red-50/40 p-5 dark:border-red-900/60 dark:bg-red-950/10">
                <h3 className="flex items-center gap-2 font-bold text-red-700 dark:text-red-400"><Trash2 className="h-4 w-4" /> {t("Delete account")}</h3>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t("Permanently removes your account, your personal details, your course progress and the files you uploaded. Payment records stay in the academy's books without your name. This cannot be undone.")}</p>
                <button type="button" onClick={() => setConfirmDelete(true)} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700">
                    <Trash2 className="h-4 w-4" /> {t("Delete my account")}</button>
            </div>

            {confirmDelete && (
                <div role="dialog" aria-modal="true" aria-labelledby="delete-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && close()}>
                    <form onSubmit={deleteAccount} className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-gray-900">
                        <div className="flex gap-4 p-6">
                            <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/50"><Trash2 className="h-6 w-6" /></span>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-3">
                                    <h3 id="delete-title" className="text-lg font-bold text-gray-900 dark:text-white">{t("Delete your account?")}</h3>
                                    <button type="button" onClick={close} aria-label={t("Close")} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
                                </div>
                                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t("Enter your password to confirm. Your personal data will be removed; payments stay in the academy's books without your name.")}</p>
                                <label htmlFor="delete-password" className="mb-1.5 mt-4 block text-sm font-semibold text-gray-700 dark:text-gray-300">{t("Password")}</label>
                                <input id="delete-password" type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)}
                                    className="w-full rounded-xl border border-gray-300 bg-gray-50 px-4 py-2.5 text-gray-900 outline-none focus:ring-2 focus:ring-red-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white" />
                                {error && <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
                            </div>
                        </div>
                        <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/80 px-6 py-4 sm:flex-row sm:justify-end dark:border-gray-800 dark:bg-gray-950/50">
                            <button type="button" onClick={close} className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">{t("Cancel")}</button>
                            <button type="submit" disabled={!password || loading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                                {loading && <Loader2 className="h-4 w-4 animate-spin" />} {t("Delete permanently")}</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
};

export default AccountTab;
