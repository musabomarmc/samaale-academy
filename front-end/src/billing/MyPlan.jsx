import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Award, Clock, CreditCard, Loader2, Receipt, ShoppingBag, X } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { useSubscription } from "../context/subscription.context.jsx";
import PlanStatus from "../components/PlanStatus.jsx";
import { Page, Panel, EmptyState } from "../components/DashboardKit.jsx";
import { formatDate, formatPrice } from "../utils/format.js";
import { describePayment } from "../utils/paymentSms.js";
import { METHOD_NAMES } from "../utils/paymentMethods.js";
import { useT } from "../i18n/online.js";
import { courses } from "../offline/courses.js";
import CourseLogo from "../components/CourseLogo.jsx";
import { confirmDialog } from "../components/ConfirmDialog.jsx";

const STATUS = {
    active: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400",
    pending: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400",
    rejected: "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400"
};

const MyPlan = () => {
    const t = useT();
    const { user } = useApi();
    const { summary, loaded, cancelRequest, cancelPurchase, myCertificates } = useSubscription();
    const [certificates, setCertificates] = useState(null);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        myCertificates().then((res) => setCertificates(res.success ? res.data : []));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (["teacher", "admin"].includes(user?.role)) {
        return (
            <Page>
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{t("My plan")}</h1>
                <Panel><EmptyState Icon={Award} title={t("You have full access")} text={t("{{v0}} accounts can open every course without a plan.", { v0: user.role === "admin" ? t("Admin") : t("Teacher") })} /></Panel>
            </Page>
        );
    }

    const cancel = async (p) => {
        if (!await confirmDialog(t("Cancel this payment request?"))) return;
        const res = p.kind === "course" ? await cancelPurchase(p._id) : await cancelRequest(p._id);
        setMessage({ ok: res.success, text: res.message });
    };

    // Plan payments and single-course purchases, newest first
    const payments = [
        ...(summary?.pending || []), ...(summary?.history || []).filter((s) => s.plan !== "trial"),
        ...(summary?.purchases || []).map((p) => ({ ...p, amount: p.price }))
    ].sort((a, b) => (b.status === "pending") - (a.status === "pending") || new Date(b.createdAt) - new Date(a.createdAt));
    const owned = courses.filter((c) => summary?.ownedCourses?.includes(c.id));
    // A card payment WaafiPay has not confirmed yet (for example the page was closed right after paying)
    const cardCheckout = summary?.cardCheckout;

    return (
        <Page>
            <div>
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{t("My plan")}</h1>
                <p className="text-gray-500 dark:text-gray-400 mt-1">{t("Your subscription, the courses you bought, payments and certificates.")}</p>
            </div>

            {cardCheckout && (
                <div className="flex flex-col gap-3 rounded-2xl bg-blue-50 dark:bg-blue-950/30 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-start gap-3 text-sm text-blue-900 dark:text-blue-200">
                        <CreditCard className="h-5 w-5 flex-shrink-0" />
                        <span>{t("Did you pay {{amount}} by card for the {{plan}}? We have not received WaafiPay's confirmation yet.", { amount: formatPrice(cardCheckout.amount), plan: t(cardCheckout.planName) })}</span>
                    </p>
                    <Link to={`/checkout/card-return?ref=${encodeURIComponent(cardCheckout.ref)}`} className="flex-shrink-0 rounded-xl bg-blue-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-blue-700">{t("Check payment status")}</Link>
                </div>
            )}

            {!loaded ? <div className="flex justify-center py-10 sm:py-16"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div> : <PlanStatus />}

            {message && (
                <p role="status" className={`p-3 rounded-xl text-sm ${message.ok ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300" : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400"}`}>{t(message.text)}</p>
            )}

            {owned.length > 0 && (
                <Panel title={t("Courses you own")} action={<Link to="/pricing#courses" className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">{t("Buy another course")}</Link>}>
                    <p className="-mt-2 mb-4 text-sm text-gray-500 dark:text-gray-400">{t("Courses you bought: every lesson, no daily limit and the certificate, with or without a plan.")}</p>
                    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {owned.map((course) => (
                            <li key={course.id}>
                                <Link to={course.courseLink} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                                    <CourseLogo course={course} className="h-8 w-8" />
                                    <span className="flex-1 text-sm font-semibold text-gray-900 dark:text-white">{t(course.courseName)}</span>
                                    <ArrowRight className="h-4 w-4 text-gray-400" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </Panel>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
                <Panel title={t("Payments")} action={<Link to="/pricing" className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">{t("Buy a plan or a course")}</Link>}>
                    {payments.length === 0 ? (
                        <EmptyState Icon={Receipt} title={t("No payments yet")} text={t("Plans and courses you buy appear here with their status.")} />
                    ) : (
                        <ul className="divide-y divide-gray-100 dark:divide-gray-800 -my-2">
                            {payments.map((p) => (
                                <li key={p._id} className="py-3 flex items-start gap-3">
                                    <div className="flex-1 min-w-0">
                                        <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-white">
                                            {p.kind === "course" && <ShoppingBag className="h-3.5 w-3.5 text-blue-500" />}
                                            {p.kind === "course" ? t("{{course}} course", { course: p.courseName }) : t(p.planName)} · {formatPrice(p.amount)}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {METHOD_NAMES[p.payment?.method] || p.payment?.method} · {describePayment(p.payment)}
                                        </p>
                                        {p.kind === "course" && p.status === "active" && <p className="text-xs text-gray-500 dark:text-gray-400">{t("Owned")}</p>}
                                        {p.status === "active" && p.expiresAt && <p className="text-xs text-gray-500 dark:text-gray-400">{t("Valid {{v0}} – {{v1}}", { v0: formatDate(p.startsAt), v1: formatDate(p.expiresAt) })}</p>}
                                        {p.review?.note && <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{t("Note:")} {t(p.review.note)}</p>}
                                    </div>
                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${STATUS[p.status]}`}>
                                        {p.status === "pending" ? <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {t("pending")}</span> : p.status}
                                    </span>
                                    {p.status === "pending" && (
                                        <button type="button" onClick={() => cancel(p)} aria-label={t("Cancel request")} className="p-1 text-gray-400 hover:text-red-600"><X className="h-4 w-4" /></button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </Panel>

                <Panel title={t("Certificates")}>
                    {certificates === null ? null : certificates.length === 0 ? (
                        <EmptyState Icon={Award} title={t("No certificates yet")} text={t("Finish every lesson of a course to earn its certificate (included with paid plans and bought courses).")} />
                    ) : (
                        <ul className="space-y-3">
                            {certificates.map((cert) => (
                                <li key={cert.code}>
                                    <Link to={`/certificates/${cert.course}`} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                                        <Award className="h-8 w-8 text-amber-500" />
                                        <span className="flex-1">
                                            <span className="block text-sm font-semibold text-gray-900 dark:text-white">{cert.courseName}</span>
                                            <span className="block text-xs text-gray-500 dark:text-gray-400">{cert.code} · {formatDate(cert.issuedAt)}</span>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </Panel>
            </div>
        </Page>
    );
};

export default MyPlan;
