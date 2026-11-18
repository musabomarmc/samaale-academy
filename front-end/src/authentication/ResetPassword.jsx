import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, CheckCircle2, KeyRound, Loader2, LinkIcon } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import {
    AccentProvider, Alert, PasswordField, PasswordStrength, PrimaryButton, passwordRuleError
} from "../components/FormKit.jsx";
import AuthLayout from "./components/AuthLayout.jsx";
import { useT } from "../i18n/online.js";

const REDIRECT_SECONDS = 4;

const readToken = () => new URLSearchParams(window.location.search).get("token") || "";

// Step 2 of "Forgot password": /reset-password?token=… from the email. Checks the link, then sets a new password.
const ResetPassword = () => {
    const t = useT();
    const navigate = useNavigate();
    const { CheckResetToken, ResetPassword: SaveNewPassword } = useApi();

    const [token] = useState(readToken);
    const [status, setStatus] = useState(token ? "checking" : "invalid"); // checking | ready | invalid | done
    const [min, setMin] = useState(8);
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [errors, setErrors] = useState({});
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);

    useEffect(() => {
        if (!token) return;
        // Take the token out of the address bar (and so out of the browser history); it stays in memory
        if (window.location.search) window.history.replaceState(window.history.state, "", window.location.pathname);
        let active = true;
        CheckResetToken(token).then((res) => {
            if (!active) return;
            if (res.success) {
                setMin(res.passwordMin || 8);
                setStatus("ready");
            } else {
                setStatus("invalid");
                if (res.status !== 400) setError(res.message);
            }
        });
        return () => { active = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]);

    // After success: a short countdown, then the sign-in page
    useEffect(() => {
        if (status !== "done") return;
        if (secondsLeft <= 0) {
            navigate("/sign-in", { replace: true, state: { notice: "Your password has been reset. You can now sign in with your new password." } });
            return;
        }
        const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
        return () => clearTimeout(timer);
    }, [status, secondsLeft, navigate]);

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        const next = {
            password: passwordRuleError(password, min) && t(passwordRuleError(password, min), { min }),
            confirm: !confirm ? t("Confirm your new password") : confirm !== password && t("Passwords do not match")
        };
        setErrors(next);
        if (next.password || next.confirm) return;

        setSaving(true);
        const res = await SaveNewPassword(token, password, confirm);
        setSaving(false);
        if (res.success) return setStatus("done");
        if (res.code === "RESET_LINK_INVALID") return setStatus("invalid");
        setError(res.message || t("Something went wrong. Please try again."));
    };

    const card = (children) => (
        <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/60 border border-gray-100 p-6 sm:p-8">{children}</div>
    );

    let body;
    if (status === "checking") {
        body = card(
            <div className="flex items-center justify-center gap-2 py-6 text-gray-500">
                <Loader2 className="h-5 w-5 animate-spin" /> {t("Checking your link…")}
            </div>
        );
    } else if (status === "invalid") {
        body = card(
            <div className="space-y-5 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                    <LinkIcon className="h-7 w-7" />
                </span>
                <div>
                    <h2 className="text-lg font-bold text-gray-900">{t("This link can't be used")}</h2>
                    <p className="mt-1 text-sm text-gray-600">{t("Reset links work once and expire after 30 minutes. Request a new link to continue.")}</p>
                </div>
                {error && <Alert onClose={() => setError("")}>{error}</Alert>}
                <Link to="/forget-password" className="inline-flex w-full justify-center items-center gap-2 text-white font-semibold py-2.5 px-5 rounded-xl shadow-md bg-indigo-600 hover:bg-indigo-700">
                    {t("Request a new link")}
                </Link>
            </div>
        );
    } else if (status === "done") {
        body = card(
            <div className="space-y-4 text-center" role="status">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50 text-green-600">
                    <CheckCircle2 className="h-7 w-7" />
                </span>
                <div>
                    <h2 className="text-lg font-bold text-gray-900">{t("Password updated")}</h2>
                    <p className="mt-1 text-sm text-gray-600">{t("For your safety, every device was signed out. Sign in with your new password.")}</p>
                    <p className="mt-2 text-xs text-gray-500">{t("Taking you to sign in in {{secondsLeft}}s…", { secondsLeft: Math.max(0, secondsLeft) })}</p>
                </div>
                <Link to="/sign-in" replace className="inline-flex w-full justify-center items-center gap-2 text-white font-semibold py-2.5 px-5 rounded-xl shadow-md bg-indigo-600 hover:bg-indigo-700">
                    {t("Sign in now")}
                </Link>
            </div>
        );
    } else {
        body = card(
            <form onSubmit={submit} noValidate className="space-y-5">
                {error && <Alert onClose={() => setError("")}>{error}</Alert>}
                <div>
                    <PasswordField
                        label={t("New password")}
                        required
                        id="new-password"
                        autoComplete="new-password"
                        autoFocus
                        value={password}
                        error={errors.password}
                        onChange={(e) => { setPassword(e.target.value); setErrors((x) => ({ ...x, password: null })); }}
                    />
                    <PasswordStrength password={password} min={min} />
                </div>
                <PasswordField
                    label={t("Confirm new password")}
                    required
                    id="confirm-password"
                    autoComplete="new-password"
                    value={confirm}
                    error={errors.confirm}
                    onChange={(e) => { setConfirm(e.target.value); setErrors((x) => ({ ...x, confirm: null })); }}
                />
                <PrimaryButton type="submit" loading={saving} loadingText={t("Saving…")} className="w-full">
                    <KeyRound className="h-5 w-5" /> {t("Set new password")}
                </PrimaryButton>
            </form>
        );
    }

    return (
        <AccentProvider role="student">
            <AuthLayout>
                <div className="mx-auto max-w-md">
                    <div className="mb-6">
                        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">{t("Choose a new password")}</h1>
                        <p className="mt-2 text-gray-600">{t("Use a password you don't use on other websites.")}</p>
                    </div>
                    {body}
                    <div className="mt-6 text-center">
                        <Link to="/sign-in" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-800">
                            <ChevronLeft className="h-4 w-4" /> {t("Back to sign in")}
                        </Link>
                    </div>
                </div>
            </AuthLayout>
        </AccentProvider>
    );
};

export default ResetPassword;
