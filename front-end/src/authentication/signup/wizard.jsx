/* eslint-disable react-refresh/only-export-components */
import { useState } from "react";
import { Alert, Stepper, StepNav } from "../../components/FormKit.jsx";
import { useT } from "../../i18n/online.js";

// ---------- validation helpers (the server re-checks everything) ----------

export const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const PHONE_RE = /^\+?[0-9\s-]{7,20}$/;
export const USERNAME_RE = /^[a-zA-Z0-9._-]{4,30}$/;
export const URL_RE = /^https?:\/\/\S+\.\S+$/;

export const filled = (value) => (typeof value === "string" ? value.trim() !== "" : value !== undefined && value !== null);

export const ageOf = (dateOfBirth) => {
    const dob = new Date(dateOfBirth);
    const today = new Date();
    const age = today.getFullYear() - dob.getFullYear();
    const birthdayPassed = today.getMonth() > dob.getMonth() ||
        (today.getMonth() === dob.getMonth() && today.getDate() >= dob.getDate());
    return birthdayPassed ? age : age - 1;
};

export const validYear = (year) => {
    const n = Number(year);
    return Number.isInteger(n) && n >= 1950 && n <= new Date().getFullYear() + 1;
};

export const emailError = (email, domain) => {
    if (!EMAIL_RE.test(email || "")) return "Please enter a valid email address";
    if (domain && !email.toLowerCase().endsWith(`@${domain}`)) return `Must end with @${domain}`;
    return null;
};

// Keeps only the entries whose message is truthy: { field: "message" }
export const collect = (checks) => Object.fromEntries(Object.entries(checks).filter(([, message]) => message));

export const dobError = (dateOfBirth, minAge) => {
    if (!filled(dateOfBirth)) return "Date of birth is required";
    if (new Date(dateOfBirth) >= new Date()) return "Date of birth must be in the past";
    if (ageOf(dateOfBirth) < minAge) return `You must be at least ${minAge} years old`;
    return null;
};

// The same rule as the server for every role: at least `min` characters with a letter and a number
export const passwordErrors = (values, min) => collect({
    password: values.password.length < min ? `At least ${min} characters`
        : !(/[A-Za-z]/.test(values.password) && /[0-9]/.test(values.password)) ? "Include at least one letter and one number"
            : null,
    confirmPassword: values.confirmPassword !== values.password && "Passwords do not match"
});

// Common countries for the nationality / country inputs (free text is still allowed)
export const COUNTRIES = ["Somalia", "Kenya", "Ethiopia", "Djibouti", "Uganda", "Tanzania", "Egypt", "Sudan", "Turkey", "United Arab Emirates", "Saudi Arabia", "United Kingdom", "United States"];

export const CountryList = ({ id }) => (
    <datalist id={id}>
        {COUNTRIES.map((country) => <option key={country} value={country} />)}
    </datalist>
);

// The JSON "data" part plus files, as the /api/auth/sign_up endpoint expects
export const toFormData = (data, files) => {
    const formData = new FormData();
    formData.append("data", JSON.stringify(data));
    for (const [field, value] of Object.entries(files)) {
        for (const file of [value].flat()) if (file) formData.append(field, file);
    }
    return formData;
};

// ---------- form state ----------

export const useSignupForm = (initial) => {
    const [values, setValues] = useState(initial);
    const [errors, setErrors] = useState({});

    const set = (name, value) => {
        setValues((current) => ({ ...current, [name]: value }));
        setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
    };

    // Props for a TextField / SelectField / TextAreaField
    const field = (name) => ({
        id: name,
        name,
        value: values[name] ?? "",
        onChange: (e) => set(name, e.target.value),
        error: errors[name]
    });

    // Props for components that call onChange(value) directly
    const control = (name) => ({
        id: name,
        value: values[name],
        onChange: (value) => set(name, value),
        error: errors[name]
    });

    return { values, set, field, control, errors, setErrors };
};

// ---------- multi-step shell ----------

// steps: [{ title, render(), validate?(values) => errors, onNext?() => Promise<string|null> }]
// onSubmit() => Promise<string|null> (an error message, or null on success)
export const Wizard = ({ form, steps, onSubmit, submitLabel }) => {
    const t = useT();
    const [current, setCurrent] = useState(0);
    const [busy, setBusy] = useState(false);
    const [alert, setAlert] = useState("");
    const step = steps[current];
    const isLast = current === steps.length - 1;

    const advance = async (e) => {
        e.preventDefault();
        setAlert("");

        const errors = step.validate?.(form.values) || {};
        form.setErrors(errors);
        if (Object.keys(errors).length) {
            setAlert(t("Please fix the highlighted fields."));
            return;
        }

        setBusy(true);
        try {
            const error = await (isLast ? onSubmit() : step.onNext?.());
            if (error) return setAlert(error);
            if (!isLast) {
                setCurrent(current + 1);
                window.scrollTo({ top: 0, behavior: "smooth" });
            }
        } finally {
            setBusy(false);
        }
    };

    const back = () => {
        setAlert("");
        form.setErrors({});
        setCurrent(current - 1);
    };

    return (
        <form onSubmit={advance} noValidate>
            <Stepper steps={steps} current={current} />
            {alert && <div className="mb-5"><Alert onClose={() => setAlert("")}>{alert}</Alert></div>}
            <div className="space-y-5">{step.render()}</div>
            <StepNav current={current} total={steps.length} onBack={back} busy={busy} submitLabel={submitLabel} />
        </form>
    );
};
