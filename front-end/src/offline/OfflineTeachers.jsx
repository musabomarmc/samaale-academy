import { useEffect, useState } from "react";
import { Clapperboard, Film, Loader2, Mail, MapPin, Pencil, Phone, Presentation, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import TeacherVideoAccess from "../components/TeacherVideoAccess.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import { Badge, FormField, inputClass } from "../online/onlineKit.jsx";
import { Modal, Notice, PageHeading, primaryButton, secondaryButton, modalActions } from "../online/teachingKit.jsx";
import { BookOpen } from "lucide-react";
import { useT, verbatim, formatDate } from "../i18n/online.js";
import { confirmDialog } from "../components/ConfirmDialog.jsx";

const EMPTY = { fullName: "", email: "", phone: "", gender: "", city: "", country: "", specialization: "", teachingExperience: "", bio: "", linkedIn: "" };

const Count = ({ Icon, value, label, tone = "text-gray-900 dark:text-white" }) => (
    <span className="flex flex-col items-center rounded-xl bg-gray-50 px-2 py-2.5 text-center dark:bg-gray-800/60">
        <Icon className="h-3.5 w-3.5 text-gray-400" />
        <span className={`mt-1 text-sm font-bold ${tone}`}>{value}</span>
        <span className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</span>
    </span>
);

const formOf = (teacher) => ({
    fullName: teacher.fullName || "", email: teacher.email || "", phone: teacher.phone || "", gender: teacher.gender || "", city: teacher.city || "", country: teacher.country || "",
    specialization: teacher.teacher?.specialization || "", teachingExperience: teacher.teacher?.teachingExperience ?? "", bio: teacher.teacher?.bio || "", linkedIn: teacher.teacher?.linkedIn || ""
});

// Create or edit one offline teacher (everything about them in one form)
const TeacherForm = ({ initial, editing, busy, onSubmit, onClose }) => {
    const t = useT();
    const [form, setForm] = useState(initial);
    const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
    return (
        <Modal title={editing ? t("Edit {{name}}", { name: initial.fullName }) : t("Add an offline teacher")} Icon={editing ? Pencil : UserPlus} onClose={onClose} wide>
            <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="space-y-4">
                {!editing && <p className="text-sm text-gray-500 dark:text-gray-400">{t("An active teacher account is created and a temporary password is emailed to the teacher. They will create self-paced courses and upload videos.")}</p>}
                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label={t("Full name")}><input required value={form.fullName} onChange={set("fullName")} className={inputClass} autoFocus /></FormField>
                    <FormField label={t("Email")}><input required={!editing} disabled={editing} type="email" value={form.email} onChange={set("email")} className={inputClass} /></FormField>
                    <FormField label={t("Phone (optional)")}><input value={form.phone} onChange={set("phone")} placeholder="+252 61…" className={inputClass} /></FormField>
                    <FormField label={t("Gender")}>
                        <select value={form.gender} onChange={set("gender")} className={inputClass}>
                            <option value="">{t("Not set")}</option><option value="Male">{t("Male")}</option><option value="Female">{t("Female")}</option>
                        </select>
                    </FormField>
                    <FormField label={t("Country")}><input value={form.country} onChange={set("country")} className={inputClass} /></FormField>
                    <FormField label={t("City")}><input value={form.city} onChange={set("city")} className={inputClass} /></FormField>
                    <FormField label={t("Subject / specialization")}><input value={form.specialization} onChange={set("specialization")} placeholder={t("e.g. Web development")} className={inputClass} /></FormField>
                    <FormField label={t("Years of teaching")}><input type="number" min="0" max="60" value={form.teachingExperience} onChange={set("teachingExperience")} className={inputClass} /></FormField>
                </div>
                <FormField label={t("LinkedIn or website (optional)")}><input value={form.linkedIn} onChange={set("linkedIn")} placeholder="https://" className={inputClass} /></FormField>
                <FormField label={t("Short bio (optional)")}><textarea rows={3} maxLength={1500} value={form.bio} onChange={set("bio")} className={inputClass} /></FormField>
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button type="submit" disabled={busy} className={primaryButton}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {editing ? t("Save changes") : t("Create account")}</button>
                </div>
            </form>
        </Modal>
    );
};

// Offline → Offline teachers (admins): the teachers of the self-paced courses and everything about them.
// This block never touches the online side: no classes, no online students, no monthly salary.
const OfflineTeachers = () => {
    const t = useT();
    const { OfflineRequest } = useApi();
    const [list, setList] = useState(null);
    const [form, setForm] = useState(null);   // { initial, id? }
    const [message, setMessage] = useState(null);
    const [busy, setBusy] = useState(false);

    const load = () => OfflineRequest("/teachers", { method: "GET" }).then((res) => setList(res.data || []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { load(); }, []);

    const save = async (values) => {
        setBusy(true);
        const res = await OfflineRequest(form.id ? `/teachers/${form.id}` : "/teachers", { method: form.id ? "PATCH" : "POST", body: values });
        setBusy(false);
        setMessage({ ok: res.success, text: res.message });
        if (res.success) {
            setForm(null);
            load();
        }
    };

    const toggle = async (teacher) => {
        if (teacher.status === "active" && !await confirmDialog(t("Suspend {{name}}? They are signed out.", { name: teacher.fullName }))) return;
        const res = await OfflineRequest(`/teachers/${teacher._id}/status`, { method: "PATCH", body: { status: teacher.status === "active" ? "suspended" : "active" } });
        setMessage({ ok: res.success, text: res.message });
        load();
    };

    return (
        <Page>
            <PageHeading eyebrow={t("Self-paced courses")} title={t("Offline teachers")} text={t("Teachers who create the self-paced courses and upload their videos.")}>
                <Link to="/admin/teacher-videos" className={secondaryButton}><Clapperboard className="h-4 w-4" /> {t("Teacher videos")}</Link>
                <button type="button" onClick={() => setForm({ initial: EMPTY })} className={primaryButton}><UserPlus className="h-4 w-4" /> {t("Add offline teacher")}</button>
            </PageHeading>

            <Notice message={message} />

            {!list ? (
                <div className="flex justify-center py-12 sm:py-20"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : !list.length ? (
                <div className="rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <EmptyState Icon={Presentation} title={t("No offline teachers yet")} text={t("Add a teacher who will create self-paced courses and upload their videos.")}
                        action={<button type="button" onClick={() => setForm({ initial: EMPTY })} className={primaryButton}><UserPlus className="h-4 w-4" /> {t("Add offline teacher")}</button>} />
                </div>
            ) : (
                <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {list.map((item) => (
                        <li key={item._id} className="flex flex-col rounded-3xl border border-gray-200/80 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                            <div className="flex items-start gap-3">
                                <Avatar user={item} size="lg" />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-lg font-bold text-gray-900 dark:text-white">{item.fullName}</span>
                                    <span className="block truncate text-sm text-gray-500 dark:text-gray-400">{item.teacher?.specialization || t("Teacher")}</span>
                                    <span className="mt-1 block font-mono text-[11px] text-gray-400">{item.teacher?.employeeId}</span>
                                </span>
                                {item.status === "suspended" && <Badge tone="bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300">{t("Suspended")}</Badge>}
                                {item.teacher?.program === "both" && <Badge tone="bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">{t("Also online")}</Badge>}
                            </div>
                            <ul className="mt-3 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                                <li className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{item.email}</span></li>
                                {item.phone && <li className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0" /> {item.phone}</li>}
                                {(item.city || item.country) && <li className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 shrink-0" /> {[item.city, item.country].filter(Boolean).join(", ")}</li>}
                                {item.teacher?.teachingExperience != null && <li className="flex items-center gap-2"><Presentation className="h-3.5 w-3.5 shrink-0" /> {t("{{n}} years of teaching", { n: item.teacher.teachingExperience })}</li>}
                            </ul>
                            {item.teacher?.bio && <p className="mt-2 line-clamp-3 text-sm text-gray-600 dark:text-gray-400">{verbatim(item.teacher.bio)}</p>}
                            <div className="mt-4 grid grid-cols-4 gap-2">
                                <Count Icon={BookOpen} label={t("Published")} value={item.courses.published} />
                                <Count Icon={BookOpen} label={t("Waiting")} value={item.courses.pending} tone={item.courses.pending ? "text-amber-600" : undefined} />
                                <Count Icon={Film} label={t("Videos")} value={item.videos.approved} />
                                <Count Icon={Film} label={t("To approve")} value={item.videos.pending} tone={item.videos.pending ? "text-amber-600" : undefined} />
                            </div>
                            <p className="mt-3 flex-1 text-xs text-gray-500 dark:text-gray-400">
                                {item.lastUpload ? t("Last video uploaded {{date}}", { date: formatDate(item.lastUpload, { day: true, month: "short", year: true }) }) : t("No video uploaded yet")}
                            </p>
                            <TeacherVideoAccess teacher={item} className="mt-3" />
                            <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                                <button type="button" onClick={() => setForm({ initial: formOf(item), id: item._id })} className={secondaryButton}><Pencil className="h-4 w-4" /> {t("Edit")}</button>
                                <button type="button" onClick={() => toggle(item)} className={secondaryButton}>{item.status === "active" ? t("Suspend") : t("Reactivate")}</button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {form && <TeacherForm initial={form.initial} editing={Boolean(form.id)} busy={busy} onSubmit={save} onClose={() => setForm(null)} />}
        </Page>
    );
};

export default OfflineTeachers;
