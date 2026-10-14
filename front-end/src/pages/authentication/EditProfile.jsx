import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, ArrowLeft, Save, KeyRound, Loader2 } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import {
    AccentProvider, Alert, TextField, TextAreaField, PasswordField, TagField, ChipSelectField, PrimaryButton
} from "../../components/auth/FormKit.jsx";
import Avatar from "../../components/Avatar.jsx";
import { displayName, roleLabel } from "../../utils/roles.js";
import { useT } from "../../i18n/online.js";

const Card = ({ title, subtitle, children }) => {
    const t = useT();

    return (
        <section className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 p-5 sm:p-7">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t(title)}</h2>
            {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t(subtitle)}</p>}
            <div className="mt-5">{children}</div>
        </section>
    );
};

const PhotoCard = () => {
    const t = useT();
    const { user, UploadAvatar } = useApi();
    const input = useRef(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    const pick = async (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) return;
        if (file.size > 3 * 1024 * 1024) return setMessage({ type: "error", text: t("The photo must be 3MB or smaller.") });
        setBusy(true);
        const res = await UploadAvatar(file);
        setBusy(false);
        setMessage({ type: res.success ? "success" : "error", text: res.message });
    };

    return (
        <Card title={t("Profile photo")} subtitle={t("JPG, PNG or WEBP, up to 3MB.")}>
            <div className="flex items-center gap-5">
                <div className="relative">
                    <Avatar user={user} size="xl" />
                    {busy && <span className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-white" /></span>}
                </div>
                <div>
                    <button type="button" onClick={() => input.current.click()} disabled={busy}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-60">
                        <Camera size={16} /> {user?.avatar ? t("Change photo") : t("Upload photo")}
                    </button>
                    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="sr-only" aria-label={t("Upload profile photo")} />
                </div>
            </div>
            {message && <div className="mt-4"><Alert type={message.type} onClose={() => setMessage(null)}>{t(message.text)}</Alert></div>}
        </Card>
    );
};

const DetailsCard = () => {
    const t = useT();
    const { user, UpdateProfile, GetAuthConfig, loading } = useApi();
    const isTeacher = user.role === "teacher";
    const [languages, setLanguages] = useState(["Somali", "English", "Arabic"]);
    const [message, setMessage] = useState(null);
    const [form, setForm] = useState(() => ({
        fullName: displayName(user),
        phone: user.phone || "",
        altPhone: user.altPhone || "",
        address: user.address || "",
        city: user.city || "",
        country: user.country || "",
        bio: user.teacher?.bio || "",
        specialization: user.teacher?.specialization || "",
        officeNumber: user.teacher?.officeNumber || "",
        linkedIn: user.teacher?.linkedIn || "",
        website: user.teacher?.website || "",
        courses: user.teacher?.courses || [],
        teachingLanguages: user.teacher?.languages || []
    }));

    useEffect(() => {
        if (isTeacher) GetAuthConfig().then((res) => res.success && setLanguages(res.data.teachingLanguages));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const field = (name) => ({ id: name, name, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });

    const save = async (e) => {
        e.preventDefault();
        setMessage(null);
        const body = {
            fullName: form.fullName, phone: form.phone, altPhone: form.altPhone,
            address: form.address, city: form.city, country: form.country
        };
        if (isTeacher) {
            body.teacher = {
                bio: form.bio, specialization: form.specialization, officeNumber: form.officeNumber,
                linkedIn: form.linkedIn, website: form.website, courses: form.courses, languages: form.teachingLanguages
            };
        }
        const res = await UpdateProfile(user._id, body);
        setMessage({ type: res.success ? "success" : "error", text: res.message });
    };

    return (
        <Card title={t("Personal details")} subtitle={t("Your email, role and ID numbers are managed by the academy.")}>
            <form onSubmit={save} className="space-y-5" noValidate>
                {message && <Alert type={message.type} onClose={() => setMessage(null)}>{t(message.text)}</Alert>}
                <TextField label={t("Full name")} required autoComplete="name" {...field("fullName")} />
                <TextField label={t("Email")} required value={user.email} disabled readOnly id="email" hint={t("Contact an admin to change your email.")} />
                <div className="grid sm:grid-cols-2 gap-4">
                    <TextField label={t("Phone")} type="tel" autoComplete="tel" {...field("phone")} />
                    {isTeacher && <TextField label={t("Alternate phone")} type="tel" {...field("altPhone")} />}
                    <TextField label={t("Address")} autoComplete="street-address" {...field("address")} />
                    <TextField label={t("City")} autoComplete="address-level2" {...field("city")} />
                    <TextField label={t("Country")} autoComplete="country-name" {...field("country")} />
                </div>

                {isTeacher && (
                    <>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 pt-3">{t("Teaching profile (shown on the Instructors page)")}</h3>
                        <TextAreaField label={t("Professional bio")} required hint={t("At least 30 characters")} {...field("bio")} />
                        <div className="grid sm:grid-cols-2 gap-4">
                            <TextField label={t("Specialization")} {...field("specialization")} />
                            <TextField label={t("Office number")} {...field("officeNumber")} />
                            <TextField label={t("LinkedIn profile")} type="url" placeholder={t("https://linkedin.com/in/…")} {...field("linkedIn")} />
                            <TextField label={t("Personal website")} type="url" placeholder={t("https://…")} {...field("website")} />
                        </div>
                        <TagField label={t("Courses you can teach")} required id="courses" value={form.courses} onChange={(courses) => setForm({ ...form, courses })} />
                        <ChipSelectField label={t("Teaching languages")} options={languages} value={form.teachingLanguages} onChange={(teachingLanguages) => setForm({ ...form, teachingLanguages })} />
                    </>
                )}

                <div className="flex justify-end">
                    <PrimaryButton type="submit" loading={loading} loadingText={t("Saving…")}><Save size={16} /> {t("Save changes")}</PrimaryButton>
                </div>
            </form>
        </Card>
    );
};

const PasswordCard = () => {
    const t = useT();
    const { user, ChangePassword } = useApi();
    const [values, setValues] = useState({ current: "", next: "", confirm: "" });
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);
    const min = user.role === "admin" ? 10 : 8;

    const submit = async (e) => {
        e.preventDefault();
        if (values.next !== values.confirm) return setMessage({ type: "error", text: t("The new passwords do not match.") });
        setBusy(true);
        const res = await ChangePassword(values.current, values.next);
        setBusy(false);
        setMessage({ type: res.success ? "success" : "error", text: res.message });
        if (res.success) setValues({ current: "", next: "", confirm: "" });
    };

    const bind = (name) => ({ id: `password-${name}`, value: values[name], onChange: (e) => setValues({ ...values, [name]: e.target.value }) });

    return (
        <Card title={t("Change password")} subtitle={user.role === "student" ? t("At least {{min}} characters, including an uppercase letter and a number.", { min }) : t("At least {{min}} characters.", { min })}>
            <form onSubmit={submit} className="space-y-4" noValidate>
                {message && <Alert type={message.type} onClose={() => setMessage(null)}>{t(message.text)}</Alert>}
                <PasswordField label={t("Current password")} required autoComplete="current-password" {...bind("current")} />
                <div className="grid sm:grid-cols-2 gap-4">
                    <PasswordField label={t("New password")} required autoComplete="new-password" {...bind("next")} />
                    <PasswordField label={t("Confirm new password")} required autoComplete="new-password" {...bind("confirm")} />
                </div>
                <div className="flex justify-end">
                    <PrimaryButton type="submit" loading={busy} loadingText={t("Updating…")} disabled={!values.current || !values.next}>
                        <KeyRound size={16} /> {t("Update password")}</PrimaryButton>
                </div>
            </form>
        </Card>
    );
};

const EditProfile = () => {
    const t = useT();
    const { user } = useApi();
    if (!user) return null;
    const accentRole = ["student", "teacher", "admin"].includes(user.role) ? user.role : "student";

    return (
        <AccentProvider role={accentRole}>
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
                <div>
                    <Link to="/profile" className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200">
                        <ArrowLeft size={16} /> {t("Back to profile")}</Link>
                    <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mt-2">{t("Edit profile")}</h1>
                    <p className="text-gray-500 dark:text-gray-400">{roleLabel(user)} · {user.email}</p>
                </div>
                <PhotoCard />
                <DetailsCard />
                <PasswordCard />
            </div>
        </AccentProvider>
    );
};

export default EditProfile;
