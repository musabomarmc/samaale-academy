import { ShieldCheck } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import {
    TextField, SelectField, PasswordField, FileField, CheckboxField, SectionTitle, Alert, useAccent
} from "../../components/FormKit.jsx";
import { Wizard, useSignupForm, collect, filled, emailError, passwordErrors, toFormData, PHONE_RE, EMAIL_RE } from "./wizard.jsx";
import { useT, tr } from "../../i18n/online.js";

const ACCESS_LABELS = { get standard() { return tr("Standard"); }, get elevated() { return tr("Elevated"); }, get super_admin() { return tr("Super Admin"); } };

const ReviewRow = ({ label, value }) => {
    const t = useT();

    return (
        <div className="flex justify-between gap-4 py-2 border-b border-gray-100 last:border-0 text-sm">
            <dt className="text-gray-500">{t(label)}</dt>
            <dd className="text-gray-800 font-medium text-right break-all">{value || "—"}</dd>
        </div>
    );
};

const AdminSignUp = ({ config, onDone }) => {
    const t = useT();
    const { VerifyInvite, Registration } = useApi();
    const accent = useAccent();
    const domain = config.emailDomains.admin;

    const form = useSignupForm({
        inviteCode: "",
        fullName: "", email: "", password: "", confirmPassword: "", phone: "", office: "", position: "",
        governmentIdNumber: "", requestedAccessLevel: "standard", profilePhoto: null,
        twoFactorEnabled: true, securityQuestion: "", securityAnswer: "", backupEmail: "",
        accuracy: false, auditPolicy: false
    });
    const { values: v, field, control } = form;

    const submit = async () => {
        const { profilePhoto, accuracy, auditPolicy, ...rest } = v;
        const data = { ...rest, role: "admin", consents: { accuracy, auditPolicy } };
        const res = await Registration(toFormData(data, { profilePhoto }));
        if (!res.success) return res.message;
        onDone(res);
        return null;
    };

    const steps = [
        {
            title: t("Invitation"),
            validate: () => collect({ inviteCode: !/^ADM-/i.test(v.inviteCode.trim()) && t("Code must start with ADM-") }),
            onNext: async () => {
                const res = await VerifyInvite(v.inviteCode.trim());
                return res.success ? null : res.message;
            },
            render: () => (
                <>
                    <Alert type="info">{t("Admin accounts are by invitation only. Ask a super admin for an invitation code.")}</Alert>
                    <TextField label={t("Admin invitation code")} required placeholder={t("ADM-XXXX-XXXX-XXXX-XXXX")} autoComplete="off"
                        {...field("inviteCode")} onChange={(e) => form.set("inviteCode", e.target.value.toUpperCase())} />
                </>
            )
        },
        {
            title: t("Identity"),
            validate: () => ({
                ...collect({
                    fullName: v.fullName.trim().length < 3 && t("Full name is required"),
                    email: emailError(v.email, domain),
                    phone: filled(v.phone) && !PHONE_RE.test(v.phone) && t("Phone is not valid"),
                    office: !v.office && t("Team is required"),
                    position: !filled(v.position) && t("Position is required"),
                    governmentIdNumber: !filled(v.governmentIdNumber) && t("Government ID number is required"),
                    requestedAccessLevel: !v.requestedAccessLevel && t("Choose an access level")
                }),
                ...passwordErrors(v, config.passwordMin.admin)
            }),
            render: () => (
                <>
                    <TextField label={t("Full name")} required autoComplete="name" {...field("fullName")} />
                    <TextField label={t("Work email")} required type="email" autoComplete="email"
                        placeholder={domain ? t("name@{{domain}}", { domain }) : t("name@example.com")}
                        hint={domain ? t("Must end with @{{domain}}", { domain }) : undefined} {...field("email")} />
                    <div className="grid sm:grid-cols-2 gap-4">
                        <PasswordField label={t("Password")} required autoComplete="new-password"
                            hint={t("At least {{min}} characters, with a letter and a number", { min: config.passwordMin.admin })} {...field("password")} />
                        <PasswordField label={t("Confirm password")} required autoComplete="new-password" {...field("confirmPassword")} />
                        <TextField label={t("Phone number")} type="tel" {...field("phone")} />
                        <SelectField label={t("Team")} required options={config.adminOffices} {...field("office")} />
                        <TextField label={t("Position")} required placeholder={t("Learner support lead")} {...field("position")} />
                        <TextField label={t("Government ID number")} required autoComplete="off" {...field("governmentIdNumber")} />
                    </div>
                    <SelectField label={t("Requested access level")} required
                        options={config.accessLevels.map((level) => ({ value: level, label: ACCESS_LABELS[level] || level }))}
                        hint={t("A super admin decides the final level")} {...field("requestedAccessLevel")} />
                    <FileField label={t("Profile photo")} image accept="image/jpeg,image/png,image/webp" maxMB={3} {...control("profilePhoto")} />
                </>
            )
        },
        {
            title: t("Security"),
            validate: () => collect({
                twoFactorEnabled: !v.twoFactorEnabled && t("Two-factor authentication is required for admins"),
                securityQuestion: !v.securityQuestion && t("Choose a security question"),
                securityAnswer: v.securityAnswer.trim().length < 2 && t("Security answer is required"),
                backupEmail: !EMAIL_RE.test(v.backupEmail) ? t("Please enter a valid email")
                    : v.backupEmail.toLowerCase() === v.email.toLowerCase() && t("Must be different from your work email")
            }),
            render: () => (
                <>
                    <div className={`flex items-start gap-3 p-4 rounded-xl border ${accent.soft}`}>
                        <ShieldCheck className="h-6 w-6 flex-shrink-0" />
                        <div className="flex-1">
                            <p className="font-semibold text-sm">{t("Two-factor authentication")}</p>
                            <p className="text-xs opacity-80 mt-0.5">{t("Each sign-in will need a 6-digit code emailed to your work address. Required for all admins.")}</p>
                        </div>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={v.twoFactorEnabled}
                            aria-label={t("Two-factor authentication")}
                            onClick={() => form.set("twoFactorEnabled", !v.twoFactorEnabled)}
                            className={`relative w-11 h-6 rounded-full transition flex-shrink-0 ${v.twoFactorEnabled ? accent.bar : "bg-gray-300"}`}
                        >
                            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${v.twoFactorEnabled ? "translate-x-5" : ""}`} />
                        </button>
                    </div>
                    {form.errors.twoFactorEnabled && <p className="text-xs text-red-600 -mt-3">{form.errors.twoFactorEnabled}</p>}
                    <SelectField label={t("Security question")} required options={config.securityQuestions} {...field("securityQuestion")} />
                    <TextField label={t("Security answer")} required autoComplete="off" hint={t("Stored hashed; not case-sensitive")} {...field("securityAnswer")} />
                    <TextField label={t("Backup email")} required type="email" hint={t("Used for account recovery")} {...field("backupEmail")} />
                </>
            )
        },
        {
            title: t("Review & consent"),
            validate: () => collect({
                accuracy: !v.accuracy && t("Required"),
                auditPolicy: !v.auditPolicy && t("Required")
            }),
            render: () => (
                <>
                    <SectionTitle>{t("Review your details")}</SectionTitle>
                    <dl className="rounded-xl border border-gray-200 px-4">
                        <ReviewRow label={t("Invitation code")} value={v.inviteCode} />
                        <ReviewRow label={t("Full name")} value={v.fullName} />
                        <ReviewRow label={t("Work email")} value={v.email} />
                        <ReviewRow label={t("Phone")} value={v.phone} />
                        <ReviewRow label={t("Team")} value={v.office} />
                        <ReviewRow label={t("Position")} value={v.position} />
                        <ReviewRow label={t("Government ID number")} value={v.governmentIdNumber} />
                        <ReviewRow label={t("Requested access")} value={ACCESS_LABELS[v.requestedAccessLevel]} />
                        <ReviewRow label={t("Two-factor authentication")} value={v.twoFactorEnabled ? t("On") : t("Off")} />
                        <ReviewRow label={t("Security question")} value={v.securityQuestion} />
                        <ReviewRow label={t("Backup email")} value={v.backupEmail} />
                    </dl>
                    <p className="text-xs text-gray-500">{t("Use Back to correct anything before submitting.")}</p>
                    <div className="space-y-3">
                        <CheckboxField {...control("accuracy")} checked={v.accuracy}>{t("I confirm the information above is accurate and complete")}</CheckboxField>
                        <CheckboxField {...control("auditPolicy")} checked={v.auditPolicy}>{t("I accept the Audit & Compliance Policy, including logging of my sign-ins and IP addresses")}</CheckboxField>
                    </div>
                </>
            )
        }
    ];

    return <Wizard form={form} steps={steps} onSubmit={submit} submitLabel={t("Submit for activation")} />;
};

export default AdminSignUp;
