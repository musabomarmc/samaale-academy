import { useEffect, useRef, useState } from "react";
import { Camera, Check, Loader2, Search, UserPlus } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import Avatar from "../components/Avatar.jsx";
import { FormField, inputClass } from "../online/onlineKit.jsx";
import { Modal, modalActions, primaryButton, secondaryButton } from "../online/teachingKit.jsx";
import { useT } from "../i18n/online.js";

const EMPTY = { fullName: "", email: "", phone: "", specialization: "", teachingExperience: "", bio: "", linkedIn: "" };

// Add a new instructor without leaving the course form: a real offline teacher account (so they also appear on the
// Instructors page and under Offline → Teachers), with their photo.
const NewInstructor = ({ onClose, onCreated }) => {
    const t = useT();
    const { OfflineRequest } = useApi();
    const input = useRef(null);
    const [form, setForm] = useState(EMPTY);
    const [photo, setPhoto] = useState(null);
    const [preview, setPreview] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

    useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

    const pick = (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError(t("Choose a JPG, PNG or WEBP picture."));
        if (file.size > 3 * 1024 * 1024) return setError(t("The photo must be 3MB or smaller."));
        setError("");
        setPhoto(file);
        setPreview(URL.createObjectURL(file));
    };

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        const res = await OfflineRequest("/teachers", { body: form });
        if (!res.success) {
            setBusy(false);
            return setError(res.message);
        }
        let avatar = null;
        if (photo) {
            const data = new FormData();
            data.append("data", "{}");
            data.append("profilePhoto", photo);
            const up = await OfflineRequest(`/teachers/${res.data._id}/photo`, { body: data });
            if (up.success) avatar = up.data.avatar;
        }
        setBusy(false);
        onCreated({ _id: res.data._id, fullName: form.fullName.trim(), email: form.email, avatar, teacher: { specialization: form.specialization } }, res.message);
    };

    return (
        <Modal title={t("Add a new instructor")} subtitle={t("They get a teacher account and appear on the Instructors page")} Icon={UserPlus} onClose={onClose} wide>
            <form onSubmit={submit} className="space-y-5">
                {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
                <div className="flex items-center gap-5">
                    <button type="button" onClick={() => input.current?.click()} className="group relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-violet-100 to-indigo-100 ring-4 ring-white shadow-md dark:from-violet-950 dark:to-indigo-950 dark:ring-gray-900">
                        {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <Camera className="mx-auto h-8 w-8 text-violet-500" />}
                        <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">{t("Change")}</span>
                    </button>
                    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="hidden" aria-label={t("Instructor photo")} />
                    <div>
                        <p className="font-semibold text-gray-900 dark:text-white">{t("Instructor photo")}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{t("A clear face photo. JPG, PNG or WEBP, up to 3MB.")}</p>
                        <button type="button" onClick={() => input.current?.click()} className="mt-2 text-sm font-semibold text-violet-600 hover:text-violet-700 dark:text-violet-400">{preview ? t("Choose another photo") : t("Upload a photo")}</button>
                    </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label={t("Full name")} required><input required value={form.fullName} onChange={set("fullName")} placeholder={t("First and last name")} className={inputClass} autoFocus /></FormField>
                    <FormField label={t("Email")} required hint={t("Their sign-in details are emailed here")}><input required type="email" value={form.email} onChange={set("email")} className={inputClass} /></FormField>
                    <FormField label={t("Subject / specialization")}><input value={form.specialization} onChange={set("specialization")} placeholder={t("e.g. Web development")} className={inputClass} /></FormField>
                    <FormField label={t("Phone (optional)")}><input value={form.phone} onChange={set("phone")} placeholder="+252 61…" className={inputClass} /></FormField>
                    <FormField label={t("Years of teaching")}><input type="number" min="0" max="60" value={form.teachingExperience} onChange={set("teachingExperience")} className={inputClass} /></FormField>
                    <FormField label={t("LinkedIn or website (optional)")}><input value={form.linkedIn} onChange={set("linkedIn")} placeholder="https://" className={inputClass} /></FormField>
                </div>
                <FormField label={t("Short bio (optional)")} hint={t("Shown with their courses and on the Instructors page")}><textarea rows={3} maxLength={1500} value={form.bio} onChange={set("bio")} className={`${inputClass} resize-y`} /></FormField>
                <div className={modalActions}>
                    <button type="button" onClick={onClose} className={secondaryButton}>{t("Cancel")}</button>
                    <button type="submit" disabled={busy} className={primaryButton}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} {t("Add instructor")}</button>
                </div>
            </form>
        </Modal>
    );
};

// Choose the course's instructor from the offline teachers (photo cards), or add a new one
const InstructorPicker = ({ value, onChange, current, onMessage }) => {
    const t = useT();
    const { OfflineRequest } = useApi();
    const [teachers, setTeachers] = useState(null);
    const [query, setQuery] = useState("");
    const [adding, setAdding] = useState(false);

    useEffect(() => {
        let cancelled = false;
        OfflineRequest("/teachers", { method: "GET" }).then((res) => {
            if (cancelled) return;
            const list = (res.data || []).filter((x) => x.status === "active");
            // keep the current instructor even when they are not an offline teacher (e.g. an admin)
            if (current?._id && !list.some((x) => String(x._id) === String(current._id))) list.unshift({ _id: current._id, fullName: current.name, avatar: current.avatar, teacher: { specialization: current.title } });
            setTeachers(list);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const shown = (teachers || []).filter((x) => `${x.fullName} ${x.email || ""} ${x.teacher?.specialization || ""}`.toLowerCase().includes(query.trim().toLowerCase()));
    const created = (teacher, message) => {
        setAdding(false);
        setTeachers((list) => [teacher, ...(list || [])]);
        onChange(teacher);
        onMessage?.({ ok: true, text: message });
    };

    return (
        <div className="space-y-3">
            {!teachers ? <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-gray-400" /></div> : (
                <>
                    {teachers.length > 6 && (
                        <span className="relative block">
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search teachers")} className={`${inputClass} pl-10`} />
                        </span>
                    )}
                    <div className="grid max-h-96 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                        {shown.map((teacher) => {
                            const on = String(value) === String(teacher._id);
                            return (
                                <button key={teacher._id} type="button" aria-pressed={on} onClick={() => onChange(on ? null : teacher)}
                                    className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${on
                                        ? "border-violet-500 bg-violet-50 shadow-sm shadow-violet-500/10 dark:border-violet-600 dark:bg-violet-950/40"
                                        : "border-gray-200 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/60"}`}>
                                    <Avatar user={teacher} size="lg" />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-bold text-gray-900 dark:text-white">{teacher.fullName}</span>
                                        <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{teacher.teacher?.specialization || teacher.email || t("Teacher")}</span>
                                        {!teacher.avatar && <span className="mt-0.5 block text-[11px] text-amber-600 dark:text-amber-400">{t("No photo yet")}</span>}
                                    </span>
                                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-violet-600 bg-violet-600 text-white" : "border-gray-300 dark:border-gray-600"}`}>
                                        {on && <Check className="h-3 w-3" strokeWidth={3} />}
                                    </span>
                                </button>
                            );
                        })}
                        <button type="button" onClick={() => setAdding(true)}
                            className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-gray-300 p-3 text-left transition hover:border-violet-400 hover:bg-violet-50/50 dark:border-gray-700 dark:hover:bg-violet-950/20">
                            <span className="grid h-16 w-16 flex-shrink-0 place-items-center rounded-full bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300"><UserPlus className="h-6 w-6" /></span>
                            <span>
                                <span className="block text-sm font-bold text-gray-900 dark:text-white">{t("Add a new instructor")}</span>
                                <span className="block text-xs text-gray-500 dark:text-gray-400">{t("Name, photo and bio")}</span>
                            </span>
                        </button>
                    </div>
                    {!teachers.length && <p className="text-sm text-gray-500 dark:text-gray-400">{t("No offline teachers yet. Add the first instructor.")}</p>}
                </>
            )}
            {adding && <NewInstructor onClose={() => setAdding(false)} onCreated={created} />}
        </div>
    );
};

export default InstructorPicker;
