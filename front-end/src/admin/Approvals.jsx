import { useEffect, useState } from "react";
import { Check, X, FileText, KeyRound, Loader2, RefreshCw, Copy } from "lucide-react";
import { useLiveRound } from "../utils/liveUpdates.js";
import { useApi } from "../context/api.context.jsx";
import { useT, tr, formatDate } from "../i18n/online.js";

const DOCUMENT_LABELS = {
    get cv() { return tr("CV"); },
    get degreeCertificate() { return tr("Degree certificate"); },
    get transcript() { return tr("Transcript"); },
    get governmentId() { return tr("Government ID"); },
    get samplePublication() { return tr("Sample publication"); }
};

// Every private document attached to a pending account, as [label, file]
const documentsOf = (user) => {
    const docs = user.teacher?.documents || {};
    return [
        ...Object.entries(DOCUMENT_LABELS).filter(([key]) => docs[key]).map(([key, label]) => [label, docs[key]]),
        ...(docs.certifications || []).map((file, i) => [`Certification ${i + 1}`, file])
    ];
};

const Detail = ({ label, value }) => {
    const t = useT();

    return value ? (
        <div>
            <dt className="text-xs text-gray-500 dark:text-gray-400">{t(label)}</dt>
            <dd className="text-sm text-gray-800 dark:text-gray-100">{value}</dd>
        </div>
    ) : null;
};

const PendingCard = ({ user, onReview }) => {
    const t = useT();
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(null);
    const tch = user.teacher;
    const a = user.admin;

    const review = async (decision) => {
        setBusy(decision);
        await onReview(user._id, decision, note);
        setBusy(null);
    };

    return (
        <article className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-5">
            <div className="flex items-start gap-4">
                {user.avatar
                    ? <img src={user.avatar} alt="" className="w-14 h-14 rounded-full object-cover flex-shrink-0" />
                    : <div className="w-14 h-14 rounded-full bg-gray-200 dark:bg-gray-800 flex-shrink-0" />}
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-bold text-gray-900 dark:text-gray-100">{user.fullName || `${user.firstName} ${user.lastName}`}</h2>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${user.role === "admin" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
                            {user.role}
                        </span>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 break-all">{user.email}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{t("Applied {{date}}", { date: formatDate(user.createdAt, { day: true, year: true }) })}</p>
                </div>
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
                {tch && <>
                    <Detail label={t("Headline")} value={tch.specialization} />
                    <Detail label={t("Experience")} value={tch.teachingExperience != null && `${tch.teachingExperience} years`} />
                    <Detail label={t("Subjects")} value={tch.courses?.join(", ")} />
                    <Detail label={t("Languages")} value={tch.languages?.join(", ")} />
                    <Detail label={t("Country")} value={user.country} />
                    <Detail label={t("Phone")} value={user.phone} />
                    <Detail label={t("LinkedIn")} value={tch.linkedIn && <a href={tch.linkedIn} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline break-all">{tch.linkedIn}</a>} />
                    <Detail label={t("Portfolio")} value={tch.website && <a href={tch.website} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline break-all">{tch.website}</a>} />
                </>}
                {a && <>
                    <Detail label={t("Team")} value={a.office} />
                    <Detail label={t("Position")} value={a.position} />
                    <Detail label={t("Requested access")} value={a.requestedAccessLevel} />
                    <Detail label={t("Government ID no.")} value={a.governmentIdNumber} />
                    <Detail label={t("Invite code")} value={a.inviteCode} />
                </>}
            </dl>

            {tch?.bio && <p className="text-sm text-gray-600 dark:text-gray-300 mt-3">{tch.bio}</p>}

            {documentsOf(user).length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                    {documentsOf(user).map(([label, file]) => (
                        <a key={file.filename} href={`/api/admin/documents/${file.filename}`} target="_blank" rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800">
                            <FileText className="h-3.5 w-3.5" /> {t(label)}
                        </a>
                    ))}
                </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 mt-4">
                <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t("Note to the applicant (optional)")}
                    className="flex-1 px-3 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 dark:text-gray-100"
                />
                <div className="flex gap-2">
                    <button onClick={() => review("reject")} disabled={!!busy}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl border border-red-200 text-red-600 text-sm font-semibold hover:bg-red-50 disabled:opacity-60">
                        {busy === "reject" ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} {t("Reject")}</button>
                    <button onClick={() => review("approve")} disabled={!!busy}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold disabled:opacity-60">
                        {busy === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {t("Approve")}</button>
                </div>
            </div>
        </article>
    );
};

const Approvals = () => {
    const t = useT();
    const { AdminRequest, user } = useApi();
    const isSuperAdmin = user?.admin?.accessLevel === "super_admin";
    const [pending, setPending] = useState(null);
    const [message, setMessage] = useState(null);
    const [invite, setInvite] = useState(null);
    const live = useLiveRound();

    const fetchPending = () => AdminRequest("/pending", { method: "GET" }).then((res) => {
        if (res.success) setPending(res.data);
        else {
            setPending((old) => old || []);
            setMessage({ type: "error", text: res.message });
        }
    });

    const load = () => {
        setPending(null);
        fetchPending();
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { fetchPending(); }, [live]);

    const review = async (id, decision, note) => {
        const res = await AdminRequest(`/users/${id}/review`, { method: "PATCH", body: { decision, note } });
        setMessage({ type: res.success ? "success" : "error", text: res.message });
        if (res.success) setPending((list) => list.filter((u) => u._id !== id));
    };

    const createInvite = async () => {
        const res = await AdminRequest("/invites", { body: { expiresInDays: 7 } });
        if (res.success) setInvite(res.data);
        else setMessage({ type: "error", text: res.message });
    };

    return (
        <div className="max-w-4xl mx-auto p-4 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{t("Account approvals")}</h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {isSuperAdmin ? t("Teacher applications and admin requests waiting for review") : t("Teacher applications waiting for review")}</p>
                </div>
                <div className="flex gap-2">
                    {isSuperAdmin && (
                        <button onClick={createInvite} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold">
                            <KeyRound className="h-4 w-4" /> {t("New admin invite")}</button>
                    )}
                    <button onClick={load} aria-label={t("Refresh")} className="p-2 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800">
                        <RefreshCw className="h-4 w-4" />
                    </button>
                </div>
            </div>

            {invite && (
                <div className="mb-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex flex-wrap items-center gap-3">
                    <span>{t("Invitation code (single use, expires {{date}}):", { date: formatDate(invite.expiresAt, { day: true, year: true }) })}</span>
                    <code className="font-mono font-bold">{invite.code}</code>
                    <button onClick={() => navigator.clipboard?.writeText(invite.code)} className="inline-flex items-center gap-1 underline">
                        <Copy className="h-3.5 w-3.5" /> {t("Copy")}</button>
                </div>
            )}

            {message && (
                <div className={`mb-4 p-3 rounded-xl text-sm border ${message.type === "error" ? "bg-red-50 border-red-200 text-red-700" : "bg-green-50 border-green-200 text-green-800"}`}>
                    {t(message.text)}
                </div>
            )}

            {pending === null ? (
                <div className="flex justify-center py-10 sm:py-16"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : pending.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-10 sm:py-16">{t("Nothing waiting for review.")}</p>
            ) : (
                <div className="space-y-4">
                    {pending.map((u) => <PendingCard key={u._id} user={u} onReview={review} />)}
                </div>
            )}
        </div>
    );
};

export default Approvals;
