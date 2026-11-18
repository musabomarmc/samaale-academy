/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Eye, EyeOff, Upload, X, FileText, AlertCircle, CheckCircle2, Info, Loader2, Check, ChevronLeft } from "lucide-react";
import { useT, tr } from "../i18n/online.js";

// Each role has its own accent colour (class names are written out in full so Tailwind can find them)
export const ACCENTS = {
    student: {
        get label() { return tr("Student"); },
        ring: "focus:ring-indigo-500/15 focus:border-indigo-500",
        button: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200",
        bar: "bg-indigo-600",
        text: "text-indigo-600 hover:text-indigo-800",
        soft: "bg-indigo-50 text-indigo-700 border-indigo-200",
        solid: "bg-indigo-600 text-white border-indigo-600",
        gradient: "from-indigo-500 to-indigo-700",
        check: "accent-indigo-600"
    },
    teacher: {
        get label() { return tr("Teacher"); },
        ring: "focus:ring-emerald-500/15 focus:border-emerald-500",
        button: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200",
        bar: "bg-emerald-600",
        text: "text-emerald-600 hover:text-emerald-800",
        soft: "bg-emerald-50 text-emerald-700 border-emerald-200",
        solid: "bg-emerald-600 text-white border-emerald-600",
        gradient: "from-emerald-500 to-emerald-700",
        check: "accent-emerald-600"
    },
    admin: {
        get label() { return tr("Admin"); },
        ring: "focus:ring-rose-500/15 focus:border-rose-500",
        button: "bg-rose-600 hover:bg-rose-700 shadow-rose-200",
        bar: "bg-rose-600",
        text: "text-rose-600 hover:text-rose-800",
        soft: "bg-rose-50 text-rose-700 border-rose-200",
        solid: "bg-rose-600 text-white border-rose-600",
        gradient: "from-rose-500 to-rose-700",
        check: "accent-rose-600"
    }
};

const AccentContext = createContext(ACCENTS.student);
export const AccentProvider = ({ role, children }) => (
    <AccentContext.Provider value={ACCENTS[role]}>{children}</AccentContext.Provider>
);
export const useAccent = () => useContext(AccentContext);

const inputClass = (accent, error, extra = "") =>
    `w-full px-4 py-3 border rounded-xl outline-none transition duration-150 text-[15px] text-gray-900 placeholder-gray-400 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] focus:bg-white focus:ring-4 ${
        error
            ? "border-red-300 bg-red-50/60 focus:ring-red-500/15 focus:border-red-500"
            : `border-gray-200 bg-gray-50/70 hover:border-gray-300 ${accent.ring}`
    } ${extra}`;

// label, hint and error may be English (they are translated here) or already translated
export const Field = ({ label, htmlFor, required, error, hint, children, className = "" }) => {
    const t = useT();

    return (
        <div className={className}>
            {label && (
                <label htmlFor={htmlFor} className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                    {t(label)}
                    {required ? <span className="text-red-500 ml-0.5">*</span> : <span className="text-gray-400 font-normal ml-1">{t("(optional)")}</span>}
                </label>
            )}
            {children}
            {error ? <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600"><AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />{t(error)}</p> : hint && <p className="text-xs text-gray-400 mt-1.5">{typeof hint === "string" ? t(hint) : hint}</p>}
        </div>
    );
};

// Text-like input wired to a form field: <TextField label="..." {...field("name")} />
export const TextField = ({ label, required, hint, error, className, type = "text", ...props }) => {
    const accent = useAccent();
    return (
        <Field label={label} htmlFor={props.id} required={required} error={error} hint={hint} className={className}>
            <input type={type} className={inputClass(accent, error)} {...props} />
        </Field>
    );
};

export const TextAreaField = ({ label, required, hint, error, className, ...props }) => {
    const accent = useAccent();
    return (
        <Field label={label} htmlFor={props.id} required={required} error={error} hint={hint} className={className}>
            <textarea rows={4} className={inputClass(accent, error, "resize-y")} {...props} />
        </Field>
    );
};

export const SelectField = ({ label, required, hint, error, className, options = [], placeholder = "Select…", ...props }) => {
    const t = useT();
    const accent = useAccent();
    return (
        <Field label={label} htmlFor={props.id} required={required} error={error} hint={hint} className={className}>
            <select className={inputClass(accent, error, "cursor-pointer")} {...props}>
                <option value="">{t(placeholder)}</option>
                {options.map((option) => {
                    const { value, label: text } = typeof option === "string" ? { value: option, label: option } : option;
                    return <option key={value} value={value}>{t(text)}</option>;
                })}
            </select>
        </Field>
    );
};

export const PasswordField = ({ label, required, hint, error, className, ...props }) => {
    const t = useT();
    const accent = useAccent();
    const [visible, setVisible] = useState(false);
    return (
        <Field label={label} htmlFor={props.id} required={required} error={error} hint={hint} className={className}>
            <div className="relative">
                <input type={visible ? "text" : "password"} className={inputClass(accent, error, "pr-12")} {...props} />
                <button
                    type="button"
                    onClick={() => setVisible(!visible)}
                    aria-label={visible ? t("Hide password") : t("Show password")}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition"
                >
                    {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
            </div>
        </Field>
    );
};

// The server's password rule (back-end/utils/signupValidation.js): at least `min` characters, a letter and a number
export const passwordRuleError = (password, min = 8) =>
    password.length < min ? "At least {{min}} characters"
        : !(/[A-Za-z]/.test(password) && /[0-9]/.test(password)) ? "Include at least one letter and one number"
            : null;

const STRENGTH = [
    { label: "Too weak", bar: "bg-red-500", text: "text-red-600" },
    { label: "Weak", bar: "bg-orange-500", text: "text-orange-600" },
    { label: "Fair", bar: "bg-amber-500", text: "text-amber-600" },
    { label: "Good", bar: "bg-lime-500", text: "text-lime-700" },
    { label: "Strong", bar: "bg-green-600", text: "text-green-700" }
];

// 0 (too weak) … 4 (strong): length first, then variety of characters
export const passwordScore = (password, min = 8) => {
    if (!password || password.length < min) return 0;
    let score = 1;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password) && /[A-Za-z]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    if (password.length >= 12) score += 1;
    return Math.min(4, score);
};

// Strength bar and the rule checklist, shown under a new-password field
export const PasswordStrength = ({ password, min = 8 }) => {
    const t = useT();
    if (!password) return null;
    const score = passwordScore(password, min);
    const level = STRENGTH[score];
    const rules = [
        [password.length >= min, t("At least {{min}} characters", { min })],
        [/[A-Za-z]/.test(password), t("A letter")],
        [/[0-9]/.test(password), t("A number")],
        [/[^A-Za-z0-9]/.test(password) || password.length >= 12, t("A symbol or 12+ characters (recommended)")]
    ];
    return (
        <div className="mt-2" aria-live="polite">
            <div className="flex gap-1" aria-hidden="true">
                {[1, 2, 3, 4].map((i) => (
                    <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${score >= i ? level.bar : "bg-gray-200"}`} />
                ))}
            </div>
            <p className={`mt-1 text-xs font-semibold ${level.text}`}>{t("Password strength: {{level}}", { level: t(level.label) })}</p>
            <ul className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-0.5">
                {rules.map(([ok, text]) => (
                    <li key={text} className={`flex items-center gap-1.5 text-xs ${ok ? "text-green-700" : "text-gray-500"}`}>
                        {ok ? <Check className="h-3.5 w-3.5" /> : <span className="h-3.5 w-3.5 inline-flex items-center justify-center">•</span>}
                        {text}
                    </li>
                ))}
            </ul>
        </div>
    );
};

const formatSize = (bytes) => (bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

// value is a File (or File[] when multiple); files over maxMB are rejected here before upload
export const FileField = ({ label, required, hint, error, className, id, accept, maxMB, multiple, value, onChange, image }) => {
    const t = useT();
    const accent = useAccent();
    const [localError, setLocalError] = useState("");
    const files = multiple ? value || [] : value ? [value] : [];

    const preview = useMemo(() => (image && value ? URL.createObjectURL(value) : null), [image, value]);
    useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

    const pick = (e) => {
        const picked = [...e.target.files];
        e.target.value = "";
        const tooBig = picked.find((file) => file.size > maxMB * 1024 * 1024);
        if (tooBig) return setLocalError(t("{{name}} is larger than {{maxMB}}MB", { name: tooBig.name, maxMB }));
        setLocalError("");
        onChange(multiple ? [...files, ...picked].slice(0, 5) : picked[0] || null);
    };

    const remove = (index) => onChange(multiple ? files.filter((_, i) => i !== index) : null);

    return (
        <Field label={label} required={required} error={localError || error} hint={hint} className={className}>
            <div className="flex items-center gap-3">
                {image && (
                    <div className="w-16 h-16 rounded-full bg-gray-100 border border-gray-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                        {preview ? <img src={preview} alt="" className="w-full h-full object-cover" /> : <Upload className="h-5 w-5 text-gray-400" />}
                    </div>
                )}
                <label
                    htmlFor={id}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed rounded-xl cursor-pointer text-sm transition hover:bg-gray-50 ${
                        localError || error ? "border-red-300 text-red-600" : "border-gray-300 text-gray-600"
                    }`}
                >
                    <Upload className="h-4 w-4" />
                    {files.length && !multiple ? t("Replace file") : t("Choose file")}
                    <span className="text-gray-400">· {t("max {{n}}MB", { n: maxMB })}</span>
                </label>
                <input id={id} type="file" accept={accept} multiple={multiple} onChange={pick} className="sr-only" />
            </div>
            {files.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                    {files.map((file, index) => (
                        <li key={file.name + index} className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg border ${accent.soft}`}>
                            <FileText className="h-4 w-4 flex-shrink-0" />
                            <span className="truncate">{file.name}</span>
                            <span className="text-xs opacity-70 ml-auto">{formatSize(file.size)}</span>
                            <button type="button" onClick={() => remove(index)} aria-label={t("Remove {{name}}", { name: file.name })} className="opacity-70 hover:opacity-100">
                                <X className="h-4 w-4" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </Field>
    );
};

export const CheckboxField = ({ checked, onChange, error, children, id }) => {
    const t = useT();
    const accent = useAccent();
    return (
        <div>
            <label htmlFor={id} className="flex items-start gap-2.5 cursor-pointer">
                <input
                    id={id}
                    type="checkbox"
                    checked={!!checked}
                    onChange={(e) => onChange(e.target.checked)}
                    className={`mt-0.5 w-4 h-4 rounded border-gray-300 ${accent.check}`}
                />
                <span className="text-sm text-gray-600 leading-snug">{children}</span>
            </label>
            {error && <p className="text-xs text-red-600 mt-1 ml-6">{t(error)}</p>}
        </div>
    );
};

// Free-text tags: type and press Enter or comma
export const TagField = ({ label, required, hint, error, className, id, value = [], onChange, placeholder }) => {
    const t = useT();
    const accent = useAccent();
    const [draft, setDraft] = useState("");

    const add = () => {
        const tag = draft.trim().replace(/,$/, "");
        if (tag && !value.some((existing) => existing.toLowerCase() === tag.toLowerCase())) onChange([...value, tag]);
        setDraft("");
    };

    return (
        <Field label={label} htmlFor={id} required={required} error={error} hint={hint || t("Press Enter to add")} className={className}>
            <div className={`flex flex-wrap gap-1.5 p-2 border rounded-xl bg-gray-50/60 ${error ? "border-red-300" : "border-gray-300"}`}>
                {value.map((tag) => (
                    <span key={tag} className={`inline-flex items-center gap-1 text-sm px-2.5 py-1 rounded-lg border ${accent.soft}`}>
                        {tag}
                        <button type="button" onClick={() => onChange(value.filter((item) => item !== tag))} aria-label={t("Remove {{tag}}", { tag })}>
                            <X className="h-3.5 w-3.5" />
                        </button>
                    </span>
                ))}
                <input
                    id={id}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                            e.preventDefault();
                            add();
                        } else if (e.key === "Backspace" && !draft && value.length) {
                            onChange(value.slice(0, -1));
                        }
                    }}
                    onBlur={add}
                    placeholder={value.length ? "" : t(placeholder || "")}
                    className="flex-1 min-w-[8rem] bg-transparent outline-none px-1.5 py-1 text-gray-800 placeholder-gray-400"
                />
            </div>
        </Field>
    );
};

export const ChipSelectField = ({ label, required, hint, error, className, options, value = [], onChange }) => {
    const t = useT();
    const accent = useAccent();
    const toggle = (option) => onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);
    return (
        <Field label={label} required={required} error={error} hint={hint} className={className}>
            <div className="flex flex-wrap gap-2">
                {options.map((option) => {
                    const selected = value.includes(option);
                    return (
                        <button
                            key={option}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggle(option)}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border text-sm transition ${
                                selected ? accent.solid : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
                            }`}
                        >
                            {selected && <Check className="h-3.5 w-3.5" />}
                            {t(option)}
                        </button>
                    );
                })}
            </div>
        </Field>
    );
};

// Single numeric input formatted as "123 456"
export const OtpField = ({ label = "Verification code", error, hint, id = "otp", value, onChange, autoFocus }) => {
    const accent = useAccent();
    const shown = value.length > 3 ? `${value.slice(0, 3)} ${value.slice(3)}` : value;
    return (
        <Field label={label} htmlFor={id} required error={error} hint={hint}>
            <input
                id={id}
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus={autoFocus}
                placeholder="000 000"
                value={shown}
                onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className={inputClass(accent, error, "text-center text-2xl font-semibold tracking-[0.4em]")}
            />
        </Field>
    );
};

// [secondsLeft, start(seconds)]
export const useCountdown = () => {
    const [left, setLeft] = useState(0);
    const timer = useRef(null);

    const start = (seconds) => {
        clearInterval(timer.current);
        setLeft(seconds);
        timer.current = setInterval(() => {
            setLeft((current) => {
                if (current <= 1) clearInterval(timer.current);
                return Math.max(0, current - 1);
            });
        }, 1000);
    };

    useEffect(() => () => clearInterval(timer.current), []);
    return [left, start];
};

export const ResendButton = ({ secondsLeft, onClick, loading, label = "Resend code" }) => {
    const t = useT();
    const accent = useAccent();
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={secondsLeft > 0 || loading}
            className={`text-sm font-medium transition disabled:text-gray-400 disabled:cursor-not-allowed ${accent.text}`}
        >
            {loading ? t("Sending…") : secondsLeft > 0 ? t("{{label}} in {{secondsLeft}}s", { label: t(label), secondsLeft }) : t(label)}
        </button>
    );
};

const ALERT_STYLES = {
    error: { box: "bg-red-50 border-red-200 text-red-700", Icon: AlertCircle, icon: "text-red-500" },
    warning: { box: "bg-amber-50 border-amber-200 text-amber-800", Icon: AlertCircle, icon: "text-amber-500" },
    success: { box: "bg-green-50 border-green-200 text-green-800", Icon: CheckCircle2, icon: "text-green-600" },
    info: { box: "bg-sky-50 border-sky-200 text-sky-800", Icon: Info, icon: "text-sky-500" }
};

export const Alert = ({ type = "error", children, onClose }) => {
    const t = useT();
    const { box, Icon, icon } = ALERT_STYLES[type];
    return (
        <div role={type === "error" ? "alert" : "status"} className={`p-3 border rounded-xl flex items-start gap-2 text-sm ${box}`}>
            <Icon className={`h-5 w-5 flex-shrink-0 ${icon}`} />
            <div className="flex-1">{typeof children === "string" ? t(children) : children}</div>
            {onClose && (
                <button type="button" onClick={onClose} aria-label={t("Dismiss")} className="opacity-60 hover:opacity-100">
                    <X className="h-4 w-4" />
                </button>
            )}
        </div>
    );
};

export const PrimaryButton = ({ loading, loadingText, children, className = "", ...props }) => {
    const t = useT();
    const accent = useAccent();
    return (
        <button
            {...props}
            disabled={loading || props.disabled}
            className={`flex justify-center items-center gap-2 text-white font-semibold py-2.5 px-5 rounded-xl transition-all shadow-md hover:shadow-lg active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed ${accent.button} ${className}`}
        >
            {loading ? <><Loader2 className="h-5 w-5 animate-spin" />{t(loadingText || "")}</> : typeof children === "string" ? t(children) : children}
        </button>
    );
};

export const Stepper = ({ steps, current }) => {
    const t = useT();
    const accent = useAccent();
    return (
        <div className="mb-6">
            <div className="flex items-center justify-between text-xs font-medium text-gray-500 mb-2">
                <span>{t("Step {{n}} of {{total}}", { n: current + 1, total: steps.length })}</span>
                <span className="text-gray-700 font-semibold">{t(steps[current].title)}</span>
            </div>
            <div className="flex gap-1.5">
                {steps.map((step, index) => (
                    <div
                        key={step.title}
                        title={t(step.title)}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${index <= current ? accent.bar : "bg-gray-200"}`}
                    />
                ))}
            </div>
        </div>
    );
};

// value: ["Mon 08:00", ...]
export const AvailabilityGrid = ({ days, slots, value = [], onChange, error }) => {
    const t = useT();
    const accent = useAccent();
    const toggle = (key) => onChange(value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);
    return (
        <Field label={t("Weekly availability")} required error={error} hint={t("Tap the 2-hour blocks you can teach (at least one)")}>
            <div className="overflow-x-auto -mx-1 px-1">
                <table className="w-full min-w-[28rem] table-fixed border-separate border-spacing-1 text-xs">
                    <thead>
                        <tr>
                            <th className="w-12" />
                            {days.map((day) => <th key={day} className="font-semibold text-gray-600 py-1">{t(day)}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {slots.map((slot) => (
                            <tr key={slot}>
                                <th className="font-normal text-gray-500 pr-1 text-right whitespace-nowrap">{slot}</th>
                                {days.map((day) => {
                                    const key = `${day} ${slot}`;
                                    const selected = value.includes(key);
                                    return (
                                        <td key={key}>
                                            <button
                                                type="button"
                                                aria-label={key}
                                                aria-pressed={selected}
                                                onClick={() => toggle(key)}
                                                className={`w-full h-8 rounded-md border transition ${selected ? accent.solid : "bg-gray-50 border-gray-200 hover:bg-gray-100"}`}
                                            >
                                                {selected && <Check className="h-3.5 w-3.5 mx-auto" />}
                                            </button>
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Field>
    );
};

export const StepNav = ({ current, total, onBack, busy, submitLabel }) => {
    const t = useT();
    const isLast = current === total - 1;
    return (
        <div className="flex items-center gap-3 pt-6 mt-6 border-t border-gray-100">
            {current > 0 && (
                <button
                    type="button"
                    onClick={onBack}
                    disabled={busy}
                    className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition disabled:opacity-60"
                >
                    <ChevronLeft className="h-4 w-4" /> {t("Back")}</button>
            )}
            <PrimaryButton type="submit" loading={busy} loadingText={t("Please wait…")} className="ml-auto">
                {isLast ? t(submitLabel) : t("Continue")}
            </PrimaryButton>
        </div>
    );
};

export const SectionTitle = ({ children }) => (
    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 pt-2">{children}</h3>
);
