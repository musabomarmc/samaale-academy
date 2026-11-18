import { createElement, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowLeft, Building2, CalendarDays, Camera, Check, CheckCircle2, Eye, EyeOff, Globe, GraduationCap, KeyRound, Languages, Link2,
    Loader2, Lock, Mail, MapPin, Phone, PhoneCall, Save, ShieldCheck, Sparkles, UserRound, X
} from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { passwordScore } from "../components/FormKit.jsx";
import Avatar from "../components/Avatar.jsx";
import { displayName, roleLabel } from "../utils/roles.js";
import { useT, formatDate } from "../i18n/online.js";

// Each role keeps its colour (class names written out in full so Tailwind finds them)
const TONES = {
    student: {
        cover: "from-indigo-600 via-violet-600 to-sky-500", button: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/25",
        focus: "focus-within:border-indigo-500 focus-within:ring-indigo-500/15", icon: "text-indigo-600 dark:text-indigo-400",
        soft: "bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:ring-indigo-900",
        bar: "bg-indigo-600", chip: "bg-indigo-600 border-indigo-600 text-white", nav: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
    },
    teacher: {
        cover: "from-emerald-600 via-teal-600 to-sky-500", button: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25",
        focus: "focus-within:border-emerald-500 focus-within:ring-emerald-500/15", icon: "text-emerald-600 dark:text-emerald-400",
        soft: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900",
        bar: "bg-emerald-600", chip: "bg-emerald-600 border-emerald-600 text-white", nav: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
    },
    admin: {
        cover: "from-rose-600 via-fuchsia-600 to-indigo-500", button: "bg-rose-600 hover:bg-rose-700 shadow-rose-600/25",
        focus: "focus-within:border-rose-500 focus-within:ring-rose-500/15", icon: "text-rose-600 dark:text-rose-400",
        soft: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-900",
        bar: "bg-rose-600", chip: "bg-rose-600 border-rose-600 text-white", nav: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
    }
};

// ---------- small building blocks ----------

const Notice = ({ message, onClose }) => {
    const t = useT();
    if (!message) return null;
    const ok = message.type === "success";
    return (
        <div role={ok ? "status" : "alert"} className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm ${ok
            ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
            : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"}`}>
            {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0" /> : <X className="mt-0.5 h-4 w-4 flex-shrink-0" />}
            <span className="flex-1">{t(message.text)}</span>
            <button type="button" onClick={onClose} aria-label={t("Dismiss")} className="opacity-60 hover:opacity-100"><X className="h-4 w-4" /></button>
        </div>
    );
};

// A numbered card with an icon header
const Section = ({ id, Icon, title, text, tone, children, aside }) => (
    <section id={id} className="scroll-mt-24 rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <header className="flex items-start gap-3.5 border-b border-gray-100 px-5 py-4 sm:px-7 dark:border-gray-800">
            <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ring-1 ${tone.soft}`}><Icon className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-gray-900 dark:text-white">{title}</h2>
                {text && <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{text}</p>}
            </div>
            {aside}
        </header>
        <div className="space-y-5 px-5 py-6 sm:px-7">{children}</div>
    </section>
);

// Label + a field with an icon inside it
const Field = ({ label, htmlFor, required, optional, hint, counter, children }) => {
    const t = useT();
    return (
        <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <label htmlFor={htmlFor} className="text-[13px] font-semibold text-gray-700 dark:text-gray-300">
                    {label}{required && <span className="ml-0.5 text-rose-500">*</span>}
                    {optional && <span className="ml-1 font-normal text-gray-400">{t("(optional)")}</span>}
                </label>
                {counter}
            </div>
            {children}
            {hint && <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
        </div>
    );
};

const Box = ({ Icon, tone, disabled, children, end }) => (
    <div className={`flex items-center gap-2.5 rounded-xl border px-3.5 transition focus-within:bg-white focus-within:ring-4 dark:focus-within:bg-gray-900 ${disabled
        ? "border-gray-200 bg-gray-100/70 dark:border-gray-800 dark:bg-gray-800/40"
        : `border-gray-200 bg-gray-50/70 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800/50 dark:hover:border-gray-600 ${tone.focus}`}`}>
        {Icon && <Icon className="h-4 w-4 flex-shrink-0 text-gray-400" />}
        {children}
        {end}
    </div>
);
const bare = "w-full min-w-0 flex-1 bg-transparent py-2.5 text-[15px] text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed disabled:text-gray-500 dark:text-gray-100 [color-scheme:light] dark:[color-scheme:dark]";

const Input = ({ Icon, tone, end, ...props }) => (
    <Box Icon={Icon} tone={tone} disabled={props.disabled} end={end}><input className={bare} {...props} /></Box>
);

const Secret = ({ tone, ...props }) => {
    const t = useT();
    const [shown, setShown] = useState(false);
    return (
        <Input Icon={Lock} tone={tone} type={shown ? "text" : "password"} {...props}
            end={<button type="button" onClick={() => setShown((v) => !v)} aria-label={shown ? t("Hide password") : t("Show password")} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>} />
    );
};

const Counter = ({ value, max, min }) => (
    <span className={`text-[11px] tabular-nums ${min && value < min ? "text-amber-600 dark:text-amber-400" : "text-gray-400"}`}>{value}/{max}</span>
);

// ---------- the profile header ----------

const ProfileHeader = ({ tone, completeness }) => {
    const t = useT();
    const { user, UploadAvatar } = useApi();
    const input = useRef(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    const pick = async (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) return;
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setMessage({ type: "error", text: "Choose a JPG, PNG or WEBP picture." });
        if (file.size > 3 * 1024 * 1024) return setMessage({ type: "error", text: "The photo must be 3MB or smaller." });
        setBusy(true);
        const res = await UploadAvatar(file);
        setBusy(false);
        setMessage({ type: res.success ? "success" : "error", text: res.message });
    };

    return (
        <section id="photo" className="scroll-mt-24 overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            {/* cover: role colour, with how complete the profile is */}
            <div className={`relative h-32 bg-gradient-to-r sm:h-36 ${tone.cover}`}>
                <div aria-hidden className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.7) 1px, transparent 1px)", backgroundSize: "18px 18px" }} />
                <div className="absolute right-4 top-4 w-52 rounded-2xl bg-white/15 p-3 text-white ring-1 ring-white/25 backdrop-blur-md sm:right-6 sm:top-5 sm:w-60">
                    <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold"><Sparkles className="h-3.5 w-3.5" /> {t("Profile complete")}</span>
                        <span className="text-sm font-extrabold tabular-nums">{completeness}%</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/25">
                        <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${completeness}%` }} />
                    </div>
                    <p className="mt-1.5 text-[11px] leading-snug text-white/85">{completeness === 100 ? t("Everything is filled in") : t("Add a photo and your details to complete it")}</p>
                </div>
            </div>
            <div className="px-5 pb-6 sm:px-7">
                {/* only the photo sits over the cover */}
                <div className="relative z-10 -mt-12 flex items-end justify-between gap-3 sm:-mt-14">
                    <button type="button" onClick={() => input.current.click()} disabled={busy} title={t("Change photo")}
                        className="group relative w-fit rounded-full bg-white ring-4 ring-white focus:outline-none focus-visible:ring-sky-400 dark:bg-gray-900 dark:ring-gray-900">
                        <Avatar user={user} size="xl" />
                        <span className={`absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white transition ${busy ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}>
                            {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <Camera className="h-6 w-6" />}
                        </span>
                        <span className={`absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center rounded-full text-white shadow-lg ring-2 ring-white dark:ring-gray-900 ${tone.bar}`}><Camera className="h-4 w-4" /></span>
                    </button>
                    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="sr-only" aria-label={t("Upload profile photo")} />
                    <button type="button" onClick={() => input.current.click()} disabled={busy}
                        className="mb-1 inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700">
                        <Camera className={`h-4 w-4 ${tone.icon}`} /> {user?.avatar ? t("Change photo") : t("Upload photo")}
                    </button>
                </div>
                <div className="mt-4">
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-2xl font-extrabold capitalize text-gray-900 dark:text-white">{displayName(user)}</h1>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${tone.soft}`}>{roleLabel(user)}</span>
                    </div>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-gray-500 dark:text-gray-400">
                        <span className="inline-flex min-w-0 items-center gap-1.5"><Mail className="h-4 w-4 flex-shrink-0" /> <span className="truncate">{user.email}</span></span>
                        {user.createdAt && <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" /> {t("Member since {{date}}", { date: formatDate(user.createdAt, { month: "long", year: true }) })}</span>}
                    </p>
                </div>
                <p className="mt-4 border-t border-gray-100 pt-3 text-xs text-gray-400 dark:border-gray-800">{t("Click your photo to change it · JPG, PNG or WEBP, up to 3MB.")}</p>
                {message && <div className="mt-3"><Notice message={message} onClose={() => setMessage(null)} /></div>}
            </div>
        </section>
    );
};

// ---------- details (personal + teaching profile) ----------

const startValues = (user) => ({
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
});

const Tags = ({ id, value, onChange, tone, placeholder }) => {
    const t = useT();
    const [draft, setDraft] = useState("");
    const add = () => {
        const tag = draft.trim().replace(/,$/, "");
        if (tag && !value.some((x) => x.toLowerCase() === tag.toLowerCase())) onChange([...value, tag]);
        setDraft("");
    };
    return (
        <Box Icon={GraduationCap} tone={tone}>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 py-2">
                {value.map((tag) => (
                    <span key={tag} className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-medium ring-1 ${tone.soft}`}>
                        {tag}
                        <button type="button" onClick={() => onChange(value.filter((x) => x !== tag))} aria-label={t("Remove {{tag}}", { tag })} className="opacity-70 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
                    </span>
                ))}
                <input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={add} placeholder={value.length ? t("Add another…") : placeholder}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
                        else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
                    }}
                    className="min-w-[8rem] flex-1 bg-transparent px-1 py-1 text-[15px] text-gray-900 outline-none placeholder:text-gray-400 dark:text-gray-100" />
            </div>
        </Box>
    );
};

const DetailsForm = ({ tone, form, setForm, saved, onSaved }) => {
    const t = useT();
    const { user, UpdateProfile, GetAuthConfig, loading } = useApi();
    const isTeacher = user.role === "teacher";
    const [languages, setLanguages] = useState(["Somali", "English", "Arabic"]);
    const [message, setMessage] = useState(null);
    const dirty = JSON.stringify(form) !== JSON.stringify(saved);

    useEffect(() => {
        if (isTeacher) GetAuthConfig().then((res) => res.success && setLanguages(res.data.teachingLanguages));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const bind = (name) => ({ id: name, name, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });

    const save = async (e) => {
        e.preventDefault();
        setMessage(null);
        if (form.fullName.trim().length < 2) return setMessage({ type: "error", text: "Enter your full name." });
        if (isTeacher && form.bio.trim().length < 30) return setMessage({ type: "error", text: "Your bio needs at least 30 characters." });
        const body = { fullName: form.fullName, phone: form.phone, altPhone: form.altPhone, address: form.address, city: form.city, country: form.country };
        if (isTeacher) {
            body.teacher = {
                bio: form.bio, specialization: form.specialization, officeNumber: form.officeNumber,
                linkedIn: form.linkedIn, website: form.website, courses: form.courses, languages: form.teachingLanguages
            };
        }
        const res = await UpdateProfile(user._id, body);
        setMessage({ type: res.success ? "success" : "error", text: res.message });
        if (res.success) onSaved();
    };

    return (
        <form onSubmit={save} noValidate className="space-y-6">
            <Section id="details" Icon={UserRound} tone={tone} title={t("Personal details")} text={t("Your email, role and ID numbers are managed by the academy.")}>
                <Notice message={message} onClose={() => setMessage(null)} />
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label={t("Full name")} htmlFor="fullName" required>
                        <Input Icon={UserRound} tone={tone} autoComplete="name" maxLength={80} {...bind("fullName")} />
                    </Field>
                    <Field label={t("Email")} htmlFor="email" hint={t("Contact an admin to change your email.")}>
                        <Input Icon={Mail} tone={tone} id="email" value={user.email} disabled readOnly end={<Lock className="h-3.5 w-3.5 text-gray-400" />} />
                    </Field>
                    <Field label={t("Phone")} htmlFor="phone" optional>
                        <Input Icon={Phone} tone={tone} type="tel" autoComplete="tel" placeholder="+252 61 …" {...bind("phone")} />
                    </Field>
                    {isTeacher && (
                        <Field label={t("Alternate phone")} htmlFor="altPhone" optional>
                            <Input Icon={PhoneCall} tone={tone} type="tel" placeholder="+252 …" {...bind("altPhone")} />
                        </Field>
                    )}
                </div>
                <div className="rounded-2xl border border-dashed border-gray-200 p-4 dark:border-gray-700">
                    <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-400"><MapPin className="h-3.5 w-3.5" /> {t("Where you live")}</p>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="sm:col-span-3">
                            <Field label={t("Address")} htmlFor="address" optional><Input Icon={MapPin} tone={tone} autoComplete="street-address" {...bind("address")} /></Field>
                        </div>
                        <Field label={t("City")} htmlFor="city" optional><Input Icon={Building2} tone={tone} autoComplete="address-level2" placeholder={t("e.g. Mogadishu")} {...bind("city")} /></Field>
                        <div className="sm:col-span-2">
                            <Field label={t("Country")} htmlFor="country" optional><Input Icon={Globe} tone={tone} autoComplete="country-name" placeholder={t("e.g. Somalia")} {...bind("country")} /></Field>
                        </div>
                    </div>
                </div>
            </Section>

            {isTeacher && (
                <Section id="teaching" Icon={GraduationCap} tone={tone} title={t("Teaching profile")} text={t("Shown to students on the Instructors page.")}>
                    <Field label={t("Professional bio")} htmlFor="bio" required counter={<Counter value={form.bio.length} max={1000} min={30} />}
                        hint={form.bio.trim().length < 30 ? t("At least 30 characters") : t("Tell students about your experience and how you teach.")}>
                        <div className={`rounded-xl border border-gray-200 bg-gray-50/70 transition focus-within:bg-white focus-within:ring-4 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800/50 dark:focus-within:bg-gray-900 ${tone.focus}`}>
                            <textarea rows={5} maxLength={1000} {...bind("bio")} className="w-full resize-y bg-transparent px-3.5 py-3 text-[15px] leading-relaxed text-gray-900 outline-none placeholder:text-gray-400 dark:text-gray-100" />
                        </div>
                    </Field>
                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label={t("Specialization")} htmlFor="specialization" optional><Input Icon={Sparkles} tone={tone} placeholder={t("e.g. Web development")} {...bind("specialization")} /></Field>
                        <Field label={t("Office number")} htmlFor="officeNumber" optional><Input Icon={Building2} tone={tone} {...bind("officeNumber")} /></Field>
                        <Field label={t("LinkedIn profile")} htmlFor="linkedIn" optional><Input Icon={Link2} tone={tone} type="url" placeholder="https://linkedin.com/in/…" {...bind("linkedIn")} /></Field>
                        <Field label={t("Personal website")} htmlFor="website" optional><Input Icon={Globe} tone={tone} type="url" placeholder="https://…" {...bind("website")} /></Field>
                    </div>
                    <Field label={t("Courses you can teach")} htmlFor="courses" required hint={t("Press Enter to add")}>
                        <Tags id="courses" tone={tone} value={form.courses} onChange={(courses) => setForm({ ...form, courses })} placeholder={t("e.g. HTML & CSS")} />
                    </Field>
                    <Field label={t("Teaching languages")}>
                        <div className="flex flex-wrap gap-2">
                            {languages.map((language) => {
                                const on = form.teachingLanguages.includes(language);
                                return (
                                    <button key={language} type="button" aria-pressed={on}
                                        onClick={() => setForm({ ...form, teachingLanguages: on ? form.teachingLanguages.filter((x) => x !== language) : [...form.teachingLanguages, language] })}
                                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${on ? tone.chip : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"}`}>
                                        {on ? <Check className="h-3.5 w-3.5" /> : <Languages className="h-3.5 w-3.5 opacity-60" />} {t(language)}
                                    </button>
                                );
                            })}
                        </div>
                    </Field>
                </Section>
            )}

            {/* Save bar: sticks to the bottom while there are unsaved changes */}
            <div className={`sticky bottom-4 z-20 transition-all duration-300 ${dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`} aria-hidden={!dirty}>
                <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white/95 px-4 py-3 shadow-2xl shadow-gray-900/10 backdrop-blur sm:flex-row sm:items-center dark:border-gray-700 dark:bg-gray-900/95">
                    <span className="flex flex-1 items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
                        <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" /></span>
                        {t("You have unsaved changes")}
                    </span>
                    <div className="flex gap-2">
                        <button type="button" tabIndex={dirty ? 0 : -1} onClick={() => { setForm(saved); setMessage(null); }}
                            className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 sm:flex-none dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">{t("Discard")}</button>
                        <button type="submit" tabIndex={dirty ? 0 : -1} disabled={loading}
                            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition active:scale-[0.98] disabled:opacity-70 sm:flex-none ${tone.button}`}>
                            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {loading ? t("Saving…") : t("Save changes")}
                        </button>
                    </div>
                </div>
            </div>
        </form>
    );
};

// ---------- password ----------

const STRENGTH = [
    ["Too weak", "bg-red-500", "text-red-600 dark:text-red-400"], ["Weak", "bg-orange-500", "text-orange-600 dark:text-orange-400"],
    ["Fair", "bg-amber-500", "text-amber-600 dark:text-amber-400"], ["Good", "bg-lime-500", "text-lime-700 dark:text-lime-400"],
    ["Strong", "bg-emerald-500", "text-emerald-600 dark:text-emerald-400"]
];

const PasswordForm = ({ tone }) => {
    const t = useT();
    const { user, ChangePassword } = useApi();
    const [values, setValues] = useState({ current: "", next: "", confirm: "" });
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);
    const min = user.role === "admin" ? 10 : 8;
    const score = passwordScore(values.next, min);
    const rules = [
        [values.next.length >= min, t("At least {{min}} characters", { min })],
        [/[A-Za-z]/.test(values.next), t("A letter")],
        [/[0-9]/.test(values.next), t("A number")],
        [/[^A-Za-z0-9]/.test(values.next) || values.next.length >= 12, t("A symbol or 12+ characters (recommended)")]
    ];
    const valid = rules.slice(0, 3).every(([ok]) => ok);
    const matches = values.confirm && values.next === values.confirm;

    const submit = async (e) => {
        e.preventDefault();
        if (!valid) return setMessage({ type: "error", text: t("At least {{min}} characters, with a letter and a number", { min }) });
        if (!matches) return setMessage({ type: "error", text: "The new passwords do not match." });
        setBusy(true);
        const res = await ChangePassword(values.current, values.next);
        setBusy(false);
        setMessage({ type: res.success ? "success" : "error", text: res.message });
        if (res.success) setValues({ current: "", next: "", confirm: "" });
    };
    const bind = (name) => ({ id: `password-${name}`, value: values[name], onChange: (e) => setValues({ ...values, [name]: e.target.value }) });

    return (
        <form onSubmit={submit} noValidate>
            <Section id="security" Icon={ShieldCheck} tone={tone} title={t("Change password")} text={t("At least {{min}} characters, with a letter and a number", { min })}>
                <Notice message={message} onClose={() => setMessage(null)} />
                <Field label={t("Current password")} htmlFor="password-current" required>
                    <Secret tone={tone} autoComplete="current-password" {...bind("current")} />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label={t("New password")} htmlFor="password-next" required>
                        <Secret tone={tone} autoComplete="new-password" {...bind("next")} />
                    </Field>
                    <Field label={t("Confirm new password")} htmlFor="password-confirm" required
                        hint={values.confirm && (matches
                            ? <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400"><Check className="h-3.5 w-3.5" /> {t("Passwords match")}</span>
                            : <span className="font-medium text-red-600 dark:text-red-400">{t("The new passwords do not match.")}</span>)}>
                        <Secret tone={tone} autoComplete="new-password" {...bind("confirm")} />
                    </Field>
                </div>
                {values.next && (
                    <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/50" aria-live="polite">
                        <div className="flex items-center gap-3">
                            <div className="flex flex-1 gap-1" aria-hidden>
                                {[1, 2, 3, 4].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${score >= i ? STRENGTH[score][1] : "bg-gray-200 dark:bg-gray-700"}`} />)}
                            </div>
                            <span className={`text-xs font-bold ${STRENGTH[score][2]}`}>{t(STRENGTH[score][0])}</span>
                        </div>
                        <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                            {rules.map(([ok, text]) => (
                                <li key={text} className={`flex items-center gap-2 text-xs ${ok ? "text-emerald-700 dark:text-emerald-400" : "text-gray-500 dark:text-gray-400"}`}>
                                    <span className={`flex h-4 w-4 items-center justify-center rounded-full ${ok ? "bg-emerald-500 text-white" : "bg-gray-200 dark:bg-gray-700"}`}>{ok && <Check className="h-3 w-3" />}</span>
                                    {text}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
                <div className="flex justify-end border-t border-gray-100 pt-5 dark:border-gray-800">
                    <button type="submit" disabled={busy || !values.current || !values.next || !values.confirm}
                        className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${tone.button}`}>
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} {busy ? t("Updating…") : t("Update password")}
                    </button>
                </div>
            </Section>
        </form>
    );
};

// ---------- the page ----------

const EditProfile = () => {
    const t = useT();
    const { user } = useApi();
    const [saved, setSaved] = useState(() => (user ? startValues(user) : null));
    const [form, setForm] = useState(saved);
    const [active, setActive] = useState("photo");

    // /edit-user#security (from Settings → Account): go straight to that part
    useEffect(() => {
        const id = window.location.hash.slice(1);
        if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    }, []);

    // Highlight the section in view
    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
            if (seen) setActive(seen.target.id);
        }, { rootMargin: "-20% 0px -60% 0px" });
        document.querySelectorAll("section[id]").forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, []);

    if (!user || !form) return null;
    const isTeacher = user.role === "teacher";
    const tone = TONES[user.role] || TONES.student;

    // Profile completeness from what is saved
    const checks = [Boolean(user.avatar), Boolean(saved.fullName), Boolean(saved.phone), Boolean(saved.city), Boolean(saved.country),
        ...(isTeacher ? [saved.bio.trim().length >= 30, Boolean(saved.specialization), saved.courses.length > 0, saved.teachingLanguages.length > 0] : [])];
    const completeness = Math.round((checks.filter(Boolean).length / checks.length) * 100);

    const nav = [["photo", Camera, "Photo"], ["details", UserRound, "Personal details"], ...(isTeacher ? [["teaching", GraduationCap, "Teaching profile"]] : []), ["security", ShieldCheck, "Password"]];

    return (
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <Link to="/profile" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"><ArrowLeft className="h-4 w-4" /> {t("Back to profile")}</Link>
                    <h1 className="mt-2 text-3xl font-extrabold text-gray-900 dark:text-white">{t("Edit profile")}</h1>
                    <p className="text-gray-500 dark:text-gray-400">{t("Keep your details up to date so the academy can reach you.")}</p>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
                {/* side navigation */}
                <nav aria-label={t("Profile sections")} className="hidden lg:block">
                    <ul className="sticky top-24 space-y-1">
                        {nav.map(([id, Icon, label]) => (
                            <li key={id}>
                                <a href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }); setActive(id); }}
                                    aria-current={active === id ? "true" : undefined}
                                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active === id ? tone.nav : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"}`}>
                                    {createElement(Icon, { className: "h-4 w-4" })} {t(label)}
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div className="min-w-0 space-y-6">
                    <ProfileHeader tone={tone} completeness={completeness} />
                    <DetailsForm tone={tone} form={form} setForm={setForm} saved={saved} onSaved={() => setSaved(form)} />
                    <PasswordForm tone={tone} />
                </div>
            </div>
        </div>
    );
};

export default EditProfile;
