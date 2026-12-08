import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, LogIn, KeyRound, ChevronLeft, Send, PlayCircle, LineChart, Award, Bot, GraduationCap } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { dashboardPath } from "../utils/roles.js";
import { takeSignOutNotice } from "../utils/sessionEvents.js";
import {
    AccentProvider, ACCENTS, Alert, TextField, PasswordField, OtpField, PrimaryButton, ResendButton, useCountdown
} from "../components/FormKit.jsx";
import { useApproval } from "./useApproval.js";
import AuthLayout, { Highlights } from "./components/AuthLayout.jsx";
import { useT, tr } from "../i18n/online.js";

const PANEL = {
    get eyebrow() { return tr("Welcome back"); },
    get title() { return tr("Continue where you left off"); },
    get text() { return tr("Your courses, your progress and your certificates are waiting for you."); },
    points: [
        [PlayCircle, "Resume your lessons on any device"],
        [LineChart, "Follow your progress through every course"],
        [Award, "View and share your certificates"],
        [Bot, "Ask Samaale AI whenever you are stuck"]
    ]
};

// Problems that are about the account's state, not wrong credentials
const NOTICE_CODES = ["PENDING_APPROVAL", "NOT_ACTIVE", "EMAIL_NOT_VERIFIED"];

// One sign-in for everyone: the server knows each account's role (and asks admins for a second code)
const Sign_in = () => {
    const t = useT();
    const { Login, SendLoginOtp, VerifyTwoFactor, ResendTwoFactor } = useApi();
    const navigate = useNavigate();
    const location = useLocation();

    const [mode, setMode] = useState("password"); // password | otp
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [otp, setOtp] = useState("");
    const [remember, setRemember] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [twoFactorToken, setTwoFactorToken] = useState(null);

    const [error, setError] = useState("");
    // e.g. "You were signed out because your account was signed in on another device"
    // …or "Your password has been reset" (passed by the reset page)
    const [notice, setNotice] = useState(() => {
        if (location.state?.notice) return { type: "success", text: location.state.notice };
        const text = takeSignOutNotice();
        return text ? { type: "warning", text } : null;
    }); // { type, text }
    // "Your account is waiting for approval" changes by itself when an admin decides
    const approval = useApproval(notice?.approvalToken);
    const decided = { active: { type: "success", text: "Your account has been approved. You can now sign in." }, rejected: { type: "error", text: "Your application was not approved. Please contact the administration." } }[approval];
    const shown = decided || notice;
    const [isLoading, setIsLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [cooldown, startCooldown] = useCountdown();

    const accent = ACCENTS.student;
    const otpMode = mode === "otp";

    const clearMessages = () => {
        setError("");
        setNotice(null);
    };

    const switchMode = (next) => {
        setMode(next);
        setOtp("");
        setOtpSent(false);
        clearMessages();
    };

    const sendOtp = async () => {
        clearMessages();
        if (!identifier.trim()) return setError(t("Enter your email address first."));
        setSending(true);
        const res = await SendLoginOtp(identifier.trim());
        setSending(false);
        if (res.success || res.retryAfter) startCooldown(res.retryAfter || 60);
        if (!res.success) return setError(res.message);
        setOtpSent(true);
        setNotice({ type: "info", text: res.message });
    };

    const finish = (res) => {
        // Back to the page that asked for sign-in, otherwise to the account's dashboard
        if (res.success) return navigate(location.state?.from || dashboardPath(res.data), { replace: true });
        if (NOTICE_CODES.includes(res.code)) setNotice({ type: "warning", text: res.message, approvalToken: res.approvalToken });
        else setError(res.message || t("Something went wrong. Please try again."));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        clearMessages();
        if (!identifier.trim()) return setError(t("Enter your email address."));
        if (otpMode && otp.length !== 6) return setError(t("Enter the 6-digit code."));
        if (!otpMode && !password) return setError(t("Enter your password."));

        setIsLoading(true);
        const res = await Login({
            identifier: identifier.trim(),
            ...(otpMode ? { otp } : { password }),
            remember
        });
        setIsLoading(false);

        if (res.success && res.twoFactorRequired) {
            setTwoFactorToken(res.twoFactorToken);
            setOtp("");
            startCooldown(60);
            setNotice({ type: "info", text: res.message });
            return;
        }
        finish(res);
    };

    const handleTwoFactor = async (e) => {
        e.preventDefault();
        clearMessages();
        if (otp.length !== 6) return setError(t("Enter the 6-digit code."));
        setIsLoading(true);
        const res = await VerifyTwoFactor(twoFactorToken, otp, remember);
        setIsLoading(false);
        if (res.status === 401 && /expired/i.test(res.messageEn || "")) setTwoFactorToken(null);
        finish(res);
    };

    const resendTwoFactor = async () => {
        clearMessages();
        setSending(true);
        const res = await ResendTwoFactor(twoFactorToken);
        setSending(false);
        if (res.success || res.retryAfter) startCooldown(res.retryAfter || 60);
        if (res.success) setNotice({ type: "info", text: res.message });
        else setError(res.message);
    };

    const messages = (
        <>
            {error && <Alert onClose={() => setError("")}>{error}</Alert>}
            {shown && <Alert type={shown.type} onClose={() => setNotice(null)}>{t(shown.text)}</Alert>}
        </>
    );

    return (
        <AccentProvider role="student">
            <AuthLayout>
                <div className="mx-auto max-w-md">
                    <div className="mb-6">
                        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">{t("Sign in")}</h1>
                        <p className="mt-2 text-gray-600">{t("Welcome back to Samaale Academy.")} {t(PANEL.text)}</p>
                        <Highlights points={PANEL.points} />
                    </div>

                    <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/60 border border-gray-100 p-6 sm:p-8">
                        {twoFactorToken ? (
                            <form onSubmit={handleTwoFactor} noValidate className="space-y-5">
                                <button type="button" onClick={() => { setTwoFactorToken(null); setOtp(""); clearMessages(); }}
                                    className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
                                    <ChevronLeft className="h-4 w-4" /> {t("Back")}</button>
                                <div>
                                    <h2 className="text-lg font-bold text-gray-900">{t("Confirm it's you")}</h2>
                                    <p className="text-sm text-gray-500 mt-1">{t("Your account uses 2-step sign-in. Enter the 6-digit code we emailed you.")}</p>
                                </div>
                                {messages}
                                <OtpField autoFocus value={otp} onChange={setOtp} />
                                <div className="text-center">
                                    <ResendButton secondsLeft={cooldown} loading={sending} onClick={resendTwoFactor} />
                                </div>
                                <PrimaryButton type="submit" loading={isLoading} loadingText={t("Verifying…")} className="w-full">
                                    <ShieldCheck className="h-5 w-5" /> {t("Verify and sign in")}</PrimaryButton>
                            </form>
                        ) : (
                            <form onSubmit={handleSubmit} noValidate className="space-y-5">
                                <div role="tablist" aria-label={t("Sign in with")} className="grid grid-cols-2 gap-1 p-1 bg-gray-100 rounded-xl">
                                    {[["password", t("Password"), LogIn], ["otp", t("Email code"), KeyRound]].map(([value, label, Icon]) => (
                                        <button key={value} type="button" role="tab" aria-selected={mode === value} onClick={() => switchMode(value)}
                                            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition ${mode === value ? "bg-white text-indigo-700 shadow" : "text-gray-600 hover:text-gray-900"}`}>
                                            <Icon className="h-4 w-4" /> {t(label)}
                                        </button>
                                    ))}
                                </div>

                                {messages}

                                <TextField
                                    label={t("Email address")}
                                    required
                                    id="identifier"
                                    type="email"
                                    autoComplete="username"
                                    placeholder={t("you@example.com")}
                                    value={identifier}
                                    onChange={(e) => { setIdentifier(e.target.value); setError(""); }}
                                />

                                {otpMode ? (
                                    !otpSent ? (
                                        <>
                                            <p className="text-sm text-gray-500 -mt-2">{t("We will email you a 6-digit code, so there is no password to remember.")}</p>
                                            <button type="button" onClick={sendOtp} disabled={sending || cooldown > 0}
                                                className={`w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border font-medium transition disabled:opacity-60 ${accent.soft}`}>
                                                <Send className="h-4 w-4" />
                                                {sending ? t("Sending…") : cooldown > 0 ? t("Send again in {{cooldown}}s", { cooldown }) : t("Email me a code")}
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <OtpField autoFocus value={otp} onChange={setOtp} />
                                            <div className="text-center">
                                                <ResendButton secondsLeft={cooldown} loading={sending} onClick={sendOtp} />
                                            </div>
                                        </>
                                    )
                                ) : (
                                    <div>
                                        <PasswordField
                                            label={t("Password")}
                                            required
                                            id="password"
                                            autoComplete="current-password"
                                            value={password}
                                            onChange={(e) => { setPassword(e.target.value); setError(""); }}
                                        />
                                        <div className="text-right mt-1.5">
                                            <Link to="/forget-password" className={`text-xs font-medium transition ${accent.text}`}>{t("Forgot your password?")}</Link>
                                        </div>
                                    </div>
                                )}

                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                                        className={`w-4 h-4 rounded border-gray-300 ${accent.check}`} />
                                    <span className="text-sm text-gray-600">{t("Keep me signed in for 30 days")}</span>
                                </label>

                                <PrimaryButton type="submit" loading={isLoading} loadingText={t("Signing in…")} className="w-full" disabled={otpMode && !otpSent}>
                                    <LogIn className="h-5 w-5" /> {t("Sign in")}</PrimaryButton>
                            </form>
                        )}
                    </div>

                    <div className="mt-6 grid gap-3">
                        <Link to="/sign-up" className="group flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 hover:border-indigo-300 hover:shadow-md transition">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><GraduationCap className="h-5 w-5" /></span>
                            <span>
                                <span className="block text-sm font-bold text-gray-900">{t("New here?")}</span>
                                <span className="block text-xs text-gray-500">{t("Create a free account")}</span>
                            </span>
                        </Link>
                    </div>

                    <div className="mt-6 flex justify-center gap-4 text-xs text-gray-400">
                        <Link to="/need-help" className="hover:text-gray-600">{t("Help")}</Link>
                        <Link to="/privacy-policy" className="hover:text-gray-600">{t("Privacy")}</Link>
                        <Link to="/terms-of-use" className="hover:text-gray-600">{t("Terms")}</Link>
                    </div>
                </div>
            </AuthLayout>
        </AccentProvider>
    );
}

export default Sign_in
