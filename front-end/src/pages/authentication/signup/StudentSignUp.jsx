import { useState } from "react";
import { Link } from "react-router-dom";
import { useApi } from "../../../context/api.context.jsx";
import {
    TextField, SelectField, PasswordField, CheckboxField, OtpField, ResendButton, Alert, useCountdown
} from "../../../components/auth/FormKit.jsx";
import { Wizard, useSignupForm, collect, filled, emailError, toFormData, PHONE_RE, CountryList } from "./wizard.jsx";
import { availableCourses } from "../../Courses/courses.js";
import { useT, rich } from "../../../i18n/online.js";

const COURSE_OPTIONS = availableCourses.map((course) => ({ value: course.id, label: course.courseName }));

// Quick learner sign-up: name, email and password, then the 6-digit code we email them
const StudentSignUp = ({ config, onDone }) => {
    const t = useT();
    const { SendSignupOtp, Registration } = useApi();
    const domain = config.emailDomains.student;
    const min = config.passwordMin.student;
    const [cooldown, startCooldown] = useCountdown();
    const [codeSentTo, setCodeSentTo] = useState("");
    const [resending, setResending] = useState(false);
    const [notice, setNotice] = useState("");

    const form = useSignupForm({ fullName: "", email: "", password: "", phone: "", country: "Somalia", interest: "", agreed: false, otp: "" });
    const { values: v, field, control } = form;

    const sendCode = async () => {
        const res = await SendSignupOtp({ email: v.email, role: "student" });
        if (res.success || res.retryAfter) startCooldown(res.retryAfter || config.otpCooldownSeconds);
        if (!res.success) return res.message;
        setCodeSentTo(v.email.toLowerCase());
        setNotice(res.message);
        return null;
    };

    const resend = async () => {
        setResending(true);
        const error = await sendCode();
        setResending(false);
        if (error) setNotice(error);
    };

    const submit = async () => {
        const data = {
            role: "student",
            fullName: v.fullName, email: v.email, password: v.password,
            phone: v.phone, country: v.country, interest: v.interest,
            otp: v.otp,
            consents: { terms: v.agreed, privacy: v.agreed }
        };
        const res = await Registration(toFormData(data, {}));
        if (!res.success) return res.message;
        onDone(res);
        return null;
    };

    const steps = [
        {
            title: t("Your details"),
            validate: () => collect({
                fullName: v.fullName.trim().length < 3 && t("Please enter your full name"),
                email: emailError(v.email, domain),
                password: v.password.length < min ? t("At least {{min}} characters", { min })
                    : !(/[A-Za-z]/.test(v.password) && /[0-9]/.test(v.password)) && t("Include at least one letter and one number"),
                phone: filled(v.phone) && !PHONE_RE.test(v.phone) && t("Phone number is not valid"),
                agreed: !v.agreed && t("Please accept to continue")
            }),
            // Email the code as we move on (unless one was just sent to this address)
            onNext: () => (codeSentTo === v.email.toLowerCase() && cooldown > 0 ? null : sendCode()),
            render: () => (
                <>
                    <TextField label={t("Full name")} required autoComplete="name" placeholder={t("Ahmed Ali Hassan")} {...field("fullName")} />
                    <TextField label={t("Email address")} required type="email" autoComplete="email"
                        placeholder={domain ? t("name@{{domain}}", { domain }) : t("you@example.com")}
                        hint={domain ? t("Use your @{{domain}} address", { domain }) : t("We will send a 6-digit code to confirm it")} {...field("email")} />
                    <PasswordField label={t("Password")} required autoComplete="new-password"
                        hint={t("At least {{min}} characters, with a letter and a number", { min })} {...field("password")} />
                    <div className="grid sm:grid-cols-2 gap-4">
                        <TextField label={t("Phone")} type="tel" autoComplete="tel" placeholder="+252 61 234 5678" {...field("phone")} />
                        <TextField label={t("Country")} list="countries" autoComplete="country-name" {...field("country")} />
                    </div>
                    <CountryList id="countries" />
                    <SelectField label={t("Which course would you like to start with?")} placeholder={t("I'm not sure yet")}
                        options={COURSE_OPTIONS} {...field("interest")} />
                    <CheckboxField {...control("agreed")} checked={v.agreed}>{rich(t("I agree to the <terms>Terms of Use</terms> and the <privacy>Privacy Policy</privacy>"), {
                        terms: (x) => <Link to="/terms-of-use" target="_blank" className="underline">{x}</Link>,
                        privacy: (x) => <Link to="/privacy-policy" target="_blank" className="underline">{x}</Link>
                    })}</CheckboxField>
                </>
            )
        },
        {
            title: t("Confirm your email"),
            validate: () => collect({ otp: !/^\d{6}$/.test(v.otp) && t("Enter the 6-digit code") }),
            render: () => (
                <>
                    {notice && <Alert type="info">{notice}</Alert>}
                    <p className="text-sm text-gray-600">{rich(t("We sent a 6-digit code to <b>{{email}}</b>. Enter it below to finish creating your account. The code expires in 10 minutes.", { email: v.email }), { b: (x) => <strong>{x}</strong> })}</p>
                    <OtpField autoFocus {...control("otp")} />
                    <div className="text-center">
                        <ResendButton secondsLeft={cooldown} loading={resending} onClick={resend} />
                    </div>
                </>
            )
        }
    ];

    return <Wizard form={form} steps={steps} onSubmit={submit} submitLabel={t("Create my account")} />;
};

export default StudentSignUp;
