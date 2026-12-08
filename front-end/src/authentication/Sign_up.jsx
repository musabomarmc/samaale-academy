import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import {
    GraduationCap, ShieldCheck, Loader2, CheckCircle2, Clock, Sparkles, BookOpen, Award, Bot,
    BadgeCheck, KeyRound, ArrowRight
} from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { AccentProvider, ACCENTS, Alert } from "../components/FormKit.jsx";
import { useApproval } from "./useApproval.js";
import AuthLayout, { Highlights } from "./components/AuthLayout.jsx";
import StudentSignUp from "./signup/StudentSignUp.jsx";
import AdminSignUp from "./signup/AdminSignUp.jsx";
import { useT, tr } from "../i18n/online.js";

const ROLES = {
    student: {
        Icon: GraduationCap,
        choice: "I want to learn",
        Form: StudentSignUp,
        get title() { return tr("Create your free account"); },
        get subtitle() { return tr("It takes less than a minute. No payment is required."); },
        panel: {
            get eyebrow() { return tr("Free 7-day trial"); },
            get title() { return tr("Start learning today"); },
            get text() { return tr("Create your account and begin with the course of your choice, at your own pace and on any device."); },
            points: [
                [Sparkles, "Seven days of free access to begin"],
                [BookOpen, "Live classes and self-paced video courses"],
                [Award, "A verifiable certificate when you finish"],
                [Bot, "Samaale AI to help you at any hour"]
            ]
        }
    },
    admin: {
        Icon: ShieldCheck,
        choice: "Academy staff",
        Form: AdminSignUp,
        get title() { return tr("Staff registration"); },
        get subtitle() { return tr("For Samaale Academy team members with an invitation code."); },
        panel: {
            get eyebrow() { return tr("Academy staff"); },
            get title() { return tr("Manage the academy"); },
            get text() { return tr("Staff accounts are created by invitation and protected with two-factor verification."); },
            points: [
                [KeyRound, "An invitation code is required"],
                [ShieldCheck, "Two-factor verification at every sign-in"],
                [BadgeCheck, "Activated by a super admin"]
            ]
        }
    }
};

const Sign_up = () => {
    const t = useT();
    const { GetAuthConfig } = useApi();
    const [params] = useSearchParams();
    // Learners sign up here; teachers are registered by the academy (Online → Teachers), staff use an invitation code
    const [role, setRole] = useState(() => (params.get("role") === "admin" ? "admin" : "student"));
    const [config, setConfig] = useState(null);
    const [configError, setConfigError] = useState("");
    const [result, setResult] = useState(null);

    const applyConfig = (res) => {
        if (res.success) setConfig(res.data);
        else setConfigError(res.message || "Could not load the sign-up form");
    };

    const loadConfig = () => {
        setConfigError("");
        GetAuthConfig().then(applyConfig);
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { GetAuthConfig().then(applyConfig); }, []);

    const { Form, title, subtitle, panel } = ROLES[role];
    const accent = ACCENTS[role];
    // The request helper puts the HTTP code in res.status, so read the account status from res.data
    // …and for a staff request, the admin's decision as soon as it is made
    const approval = useApproval(result?.approvalToken);
    const pending = result && result.data?.status !== "active" && approval !== "active";
    const rejected = approval === "rejected";

    return (
        <AccentProvider role={role}>
            <AuthLayout>
                {result ? (
                    <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/70 border border-gray-100 p-8 sm:p-10 text-center">
                        {pending
                            ? <Clock className="h-14 w-14 text-amber-500 mx-auto" />
                            : <CheckCircle2 className="h-14 w-14 text-emerald-500 mx-auto" />}
                        <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
                            {rejected ? t("Request not approved") : pending ? t("Request received") : t("Your account is ready")}
                        </h1>
                        <p className="mt-3 text-gray-600 leading-relaxed">{rejected ? t("Your application was not approved. Please contact the administration.") : approval === "active" ? t("Your account has been approved. You can now sign in.") : result.message}</p>
                        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                            {pending ? (
                                <Link to="/" className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-white font-semibold ${accent.button}`}>{t("Back to the home page")}</Link>
                            ) : (
                                <Link to="/sign-in" className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-white font-semibold ${accent.button}`}>{t("Sign in and start learning")} <ArrowRight className="h-4 w-4" />
                                </Link>
                            )}
                            <Link to="/courses" className="inline-flex items-center justify-center px-6 py-3 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50">{t("Browse the courses")}</Link>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="mb-6">
                            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">{t(title)}</h1>
                            <p className="mt-2 font-serif italic text-lg text-emerald-600">{t("Our Nation, Our Future")}</p>
                            <p className="mt-1 text-gray-600">{t(subtitle)}</p>
                            <Highlights points={panel.points} />
                        </div>

                        <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/70 border border-gray-100 p-6 sm:p-8">
                            {configError ? (
                                <Alert>
                                    {configError}{" "}
                                    <button type="button" onClick={loadConfig} className="underline font-medium">{t("Try again")}</button>
                                </Alert>
                            ) : !config ? (
                                <div className="flex justify-center py-8 sm:py-12"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
                            ) : (
                                // key resets the form when the role changes
                                <Form key={role} config={config} onDone={setResult} />
                            )}
                        </div>

                        <p className="mt-6 text-center text-sm text-gray-600">{t("Already have an account?")}<Link to="/sign-in" className={`font-semibold ml-1 ${accent.text}`}>{t("Sign in")}</Link>
                        </p>
                        <p className="mt-2 text-center text-xs text-gray-400">
                            {role === "admin"
                                ? <button type="button" onClick={() => setRole("student")} className="hover:text-gray-600">{t("Not academy staff? Create a learner account")}</button>
                                : <button type="button" onClick={() => setRole("admin")} className="hover:text-gray-600">{t("Academy staff with an invitation code?")}</button>}
                        </p>
                    </>
                )}
            </AuthLayout>
        </AccentProvider>
    );
}

export default Sign_up
