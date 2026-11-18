import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, MailCheck, Send, ShieldCheck, Clock, KeyRound } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { AccentProvider, Alert, TextField, PrimaryButton, ResendButton, useCountdown } from "../components/FormKit.jsx";
import AuthLayout, { Highlights } from "./components/AuthLayout.jsx";
import { useT } from "../i18n/online.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const POINTS = [
    [ShieldCheck, "Secure one-time link"],
    [Clock, "Expires in 30 minutes"],
    [KeyRound, "Your other devices are signed out"]
];

// Step 1 of "Forgot password": the visitor types their email and we send a one-time reset link.
// The answer is the same whether or not an account uses that email (accounts cannot be discovered here).
const ForgetPassword = () => {
    const t = useT();
    const { ForgotPassword } = useApi();
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [sentTo, setSentTo] = useState(null);
    const [sending, setSending] = useState(false);
    const [cooldown, startCooldown] = useCountdown();

    const send = async () => {
        setError("");
        const address = email.trim();
        if (!EMAIL_RE.test(address)) return setError(t("Please enter a valid email address"));
        setSending(true);
        const res = await ForgotPassword(address);
        setSending(false);
        if (!res.success) return setError(res.message || t("Something went wrong. Please try again."));
        setSentTo(address);
        startCooldown(60);
    };

    const submit = (e) => {
        e.preventDefault();
        send();
    };

    return (
        <AccentProvider role="student">
            <AuthLayout>
                <div className="mx-auto max-w-md">
                    <div className="mb-6">
                        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">{t("Forgot your password?")}</h1>
                        <p className="mt-2 text-gray-600">{t("Enter the email address of your account and we will send you a link to choose a new password.")}</p>
                        <Highlights points={POINTS} />
                    </div>

                    <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/60 border border-gray-100 p-6 sm:p-8">
                        {sentTo ? (
                            <div className="space-y-5 text-center">
                                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                                    <MailCheck className="h-7 w-7" />
                                </span>
                                <div>
                                    <h2 className="text-lg font-bold text-gray-900">{t("Check your email")}</h2>
                                    <p className="mt-1 text-sm text-gray-600">
                                        {t("If an account uses {{email}}, we have sent it a link to reset the password. The link expires in 30 minutes.", { email: sentTo })}
                                    </p>
                                    <p className="mt-2 text-xs text-gray-500">{t("Can't find it? Look in your spam folder, or send the link again.")}</p>
                                </div>
                                {error && <Alert onClose={() => setError("")}>{error}</Alert>}
                                <ResendButton secondsLeft={cooldown} loading={sending} onClick={send} label="Send the link again" />
                                <div className="pt-1">
                                    <button type="button" onClick={() => { setSentTo(null); setError(""); }}
                                        className="text-sm text-gray-500 hover:text-gray-700">{t("Use a different email")}</button>
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={submit} noValidate className="space-y-5">
                                {error && <Alert onClose={() => setError("")}>{error}</Alert>}
                                <TextField
                                    label={t("Email address")}
                                    required
                                    id="email"
                                    type="email"
                                    autoComplete="email"
                                    autoFocus
                                    placeholder={t("you@example.com")}
                                    value={email}
                                    onChange={(e) => { setEmail(e.target.value); setError(""); }}
                                />
                                <PrimaryButton type="submit" loading={sending} loadingText={t("Sending…")} className="w-full">
                                    <Send className="h-5 w-5" /> {t("Send reset link")}
                                </PrimaryButton>
                            </form>
                        )}
                    </div>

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

export default ForgetPassword;
