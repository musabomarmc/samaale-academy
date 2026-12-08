import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Copy, CheckCircle2, Clock, Loader2, Smartphone, MessageSquareText, AlertTriangle, CreditCard, Lock } from "lucide-react";
import { BsWhatsapp } from "react-icons/bs";
import { useApi } from "../context/api.context.jsx";
import { useSubscription, timeLeft } from "../context/subscription.context.jsx";
import { AccentProvider, Alert, TextField, TextAreaField, PrimaryButton } from "../components/FormKit.jsx";
import { formatPrice, formatDate } from "../utils/format.js";
import { whatsappLink } from "../config/site.js";
import { parsePaymentSms, somaliMoment, localNumber, normalizeNumber, describePayment, formatSomaliTime } from "../utils/paymentSms.js";
import { METHOD_NAMES } from "../utils/paymentMethods.js";
import { useT, rich } from "../i18n/online.js";
import { courses } from "../offline/courses.js";
import PriceTag from "../components/PriceTag.jsx";


const CopyButton = ({ text }) => {
    const t = useT();
    const [copied, setCopied] = useState(false);
    return (
        <button type="button" aria-label={t("Copy {{text}}", { text })}
            onClick={() => navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800">
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
        </button>
    );
};

// Today's date in Somalia, for the date field's upper limit
const somaliToday = () => new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);

// What a single course gives when it is bought on its own
const COURSE_FEATURES = ["Every lesson in this course", "No daily video limit", "Certificate when you finish", "One payment, nothing to renew"];

// /checkout/:planId buys a plan; /checkout/course/:courseId buys one self-paced course with a single payment.
// The two are independent: a pending plan payment never blocks buying a course, and the other way round.
const Checkout = () => {
    const t = useT();
    const { planId, courseId } = useParams();
    const { user } = useApi();
    const {
        planById, plans, paymentMethods, accountName, summary, requestPlan, cardPayments, startCardPayment,
        coursePrices, requestPurchase, startPurchaseCard
    } = useSubscription();
    const course = courseId && courses.find((c) => c.id === courseId && !c.comingSoon);
    const plan = course
        ? coursePrices[course.id] !== undefined && { id: course.id, name: course.courseName, price: coursePrices[course.id], durationLabel: "One-time payment", features: COURSE_FEATURES }
        : planById(planId);

    const [method, setMethod] = useState("");
    const [phone, setPhone] = useState(user?.phone || "");
    const [sms, setSms] = useState("");
    const [amount, setAmount] = useState("");
    const [date, setDate] = useState("");
    const [time, setTime] = useState("");
    const [reference, setReference] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [done, setDone] = useState(null);
    const [watched, setWatched] = useState(null);      // the payment this page is waiting for

    if (["teacher", "admin"].includes(user?.role)) return <Navigate to="/pricing" replace />;
    if (!plans.length || !summary) {
        return <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>;
    }
    if (!plan || plan.price === 0) return <Navigate to="/pricing" replace />;
    if (course && summary.ownedCourses?.includes(course.id)) {
        return (
            <div className="max-w-lg mx-auto px-4 py-12 sm:py-20 text-center">
                <CheckCircle2 className="h-14 w-14 mx-auto text-emerald-500" />
                <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{t("You already own this course")}</h1>
                <Link to={course.courseLink} className="inline-block mt-6 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">{t("Start learning")}</Link>
            </div>
        );
    }

    // Methods with a configured number, or all three when none are set (payment details then come via WhatsApp)
    const methods = paymentMethods.length ? paymentMethods : Object.entries(METHOD_NAMES).map(([id, name]) => ({ id, name, number: "" }));
    const chosen = methods.find((m) => m.id === method);
    // Only a payment for the same thing is "already waiting"
    const pending = course
        ? summary.purchases?.find((p) => p.course === course.id && p.status === "pending")
        : summary.pending?.[0];
    if (pending && pending._id !== watched) setWatched(pending._id);
    // The admin's decision on that payment, shown as soon as it is made
    const decided = !pending && watched ? [...(summary.history || []), ...(summary.purchases || [])].find((p) => p._id === watched) : null;
    const accessUntil = !course && summary.accessUntil && new Date(summary.accessUntil) > new Date() ? summary.accessUntil : null;

    // What the pasted SMS says, and anything in it that does not look right
    const read = sms.trim() ? parsePaymentSms(sms) : null;
    // The method whose number the SMS shows (tells a merchant payment apart from a normal EVC Plus one)
    const byRecipient = (found) => found?.recipient && methods.find((m) => m.number && normalizeNumber(m.number) === found.recipient);
    const smsMethod = byRecipient(read) || (read?.method && methods.find((m) => m.id === read.method));
    const ourNumber = normalizeNumber((smsMethod || chosen)?.number || "");
    const warnings = read ? [
        read.recipient && ourNumber && read.recipient !== ourNumber &&
            t("This SMS shows money sent to {{to}}, but our {{name}} number is {{ours}}. Please check you sent it to the right number.", { to: read.recipient, name: (smsMethod || chosen).name, ours: ourNumber }),
        read.amount != null && read.amount < plan.price && (course
            ? t("This SMS shows {{sent}}, but the {{course}} course costs {{price}}.", { sent: formatPrice(read.amount), course: plan.name, price: formatPrice(plan.price) })
            : t("This SMS shows {{sent}}, but the {{plan}} costs {{price}}.", { sent: formatPrice(read.amount), plan: t(plan.name), price: formatPrice(plan.price) }))
    ].filter(Boolean) : [];

    const pasteSms = (text) => {
        setSms(text);
        const found = parsePaymentSms(text);
        const matched = byRecipient(found);
        if (matched) setMethod(matched.id);
        else if (found.method) setMethod(found.method);
        if (found.amount != null) setAmount(String(found.amount));
        if (found.date) setDate(found.date);
        if (found.time) setTime(found.time);
    };

    // Mastercard / Visa: off to WaafiPay's secure page; the plan starts once WaafiPay approves the payment
    const payByCard = async () => {
        setError("");
        setBusy(true);
        const res = course ? await startPurchaseCard(course.id) : await startCardPayment(plan.id);
        if (res.success) return window.location.assign(res.data.hppUrl);
        setBusy(false);
        setError(res.message);
    };

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        if (method === "card") return payByCard();
        if (!method) return setError(t("Choose how you paid."));
        if (!localNumber(phone)) return setError(t("Enter the 9-digit number you paid from, for example 61 234 5678."));
        if (!(Number(amount) > 0)) return setError(t("Enter the amount you sent."));
        const paidAt = somaliMoment(date, time);
        if (!paidAt) return setError(t("Enter the date and time of your payment, as shown in the SMS."));
        setBusy(true);
        const claim = { method, phone, amountPaid: Number(amount), paidAt: paidAt.toISOString(), smsText: sms, transactionId: reference };
        const res = course ? await requestPurchase({ course: course.id, ...claim }) : await requestPlan({ plan: plan.id, ...claim });
        setBusy(false);
        if (res.success) setDone(res.data);
        else setError(res.message);
    };

    return (
        <AccentProvider role="student">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                <Link to={course ? "/pricing#courses" : "/pricing"} className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200">
                    <ArrowLeft size={16} /> {course ? t("Plans and courses") : t("All plans")}</Link>
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mt-2">{t("Checkout")}</h1>

                <div className="mt-8 grid gap-6 lg:grid-cols-5 items-start">
                    {/* Order summary */}
                    <aside className="lg:col-span-2 rounded-2xl p-6 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white">
                        <p className="text-sm text-blue-200/80">{t("You're buying")}</p>
                        <h2 className="text-2xl font-extrabold mt-1">{course ? t("{{course}} course", { course: plan.name }) : t(plan.name)}</h2>
                        <PriceTag amount={plan.price} size="xl" tone="white" caption={t(plan.durationLabel)} className="mt-4" />
                        <ul className="mt-6 space-y-2">
                            {plan.features.filter((f) => !/^No /.test(f)).map((feature) => (
                                <li key={feature} className="flex gap-2 text-sm text-blue-50"><Check className="h-4 w-4 mt-0.5 text-sky-300 flex-shrink-0" /> {t(feature)}</li>
                            ))}
                        </ul>
                        {accessUntil && (
                            <p className="mt-6 text-xs text-blue-100/80 p-3 rounded-xl bg-white/10">{t("You have access until {{date}}. This plan will start after that.", { date: formatDate(accessUntil, true) })}</p>
                        )}
                    </aside>

                    <section className="lg:col-span-3 rounded-2xl p-6 sm:p-8 bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800">
                        {decided?.status === "active" ? (
                            <div className="text-center py-6">
                                <CheckCircle2 className="h-14 w-14 mx-auto text-emerald-500" />
                                <h2 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{t("Payment confirmed")}</h2>
                                <p className="mt-2 text-gray-600 dark:text-gray-400">{t("Your {{plan}} is active. You can start learning now.", { plan: t(decided.planName) })}</p>
                                <Link to="/courses" className="inline-block mt-6 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">{t("Browse the courses")}</Link>
                            </div>
                        ) : done && !decided ? (
                            <div className="text-center py-6">
                                <CheckCircle2 className="h-14 w-14 mx-auto text-emerald-500" />
                                <h2 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{t("Payment submitted")}</h2>
                                <p className="mt-2 text-gray-600 dark:text-gray-400">{course
                                    ? rich(t("We'll match your payment of <b>{{payment}}</b> (Somalia time) with our records and unlock the {{course}} course. You'll get an email when it's ready.", { payment: describePayment(done.payment), course: plan.name }), { b: (x) => <strong>{x}</strong> })
                                    : rich(t("We'll match your payment of <b>{{payment}}</b> (Somalia time) with our records and activate your {{plan}}. You'll get an email when it's ready.", { payment: describePayment(done.payment), plan: t(plan.name) }), { b: (x) => <strong>{x}</strong> })}</p>
                                <Link to="/my-plan" className="inline-block mt-6 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">{course ? t("View my purchases") : t("View my plan")}</Link>
                            </div>
                        ) : pending ? (
                            <div className="text-center py-6">
                                <Clock className="h-12 w-12 mx-auto text-amber-500" />
                                <h2 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{t("A payment is already waiting")}</h2>
                                <p className="mt-2 text-gray-600 dark:text-gray-400">{course
                                    ? t("Your payment for the {{course}} course ({{payment}}) is being checked. The course opens as soon as it's confirmed.", { course: plan.name, payment: describePayment(pending.payment) })
                                    : t("Your {{plan}} payment ({{payment}}) is being checked. You can submit another once it's confirmed, or cancel it.", { plan: t(pending.planName), payment: describePayment(pending.payment) })}</p>
                                <Link to="/my-plan" className="inline-block mt-6 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">{course ? t("View my purchases") : t("Manage my plan")}</Link>
                            </div>
                        ) : (
                            // The shared form fields are styled for the light sign-in pages; give them dark-mode colours here
                            <form onSubmit={submit} noValidate className="space-y-6 dark:[&_label]:text-gray-200 dark:[&_input]:bg-gray-800 dark:[&_input]:text-gray-100 dark:[&_input]:border-gray-700 dark:[&_input:focus]:bg-gray-900 dark:[&_input]:[color-scheme:dark] dark:[&_textarea]:bg-gray-800 dark:[&_textarea]:text-gray-100 dark:[&_textarea]:border-gray-700 dark:[&_textarea:focus]:bg-gray-900">
                                {decided?.status === "rejected" && <Alert>{decided.review?.note ? t("Your last payment could not be confirmed: {{note}}", { note: decided.review.note }) : t("We could not confirm your payment")}</Alert>}
                                <div>
                                    <h2 className="font-bold text-gray-900 dark:text-white flex items-center gap-2"><Smartphone className="h-5 w-5 text-blue-600" /> {t("1. Send {{amount}}", { amount: formatPrice(plan.price) })}</h2>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t("Choose the service you'll pay with.")}</p>
                                    <div role="radiogroup" aria-label={t("Payment method")} className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                                        {methods.map((m) => (
                                            <button key={m.id} type="button" role="radio" aria-checked={method === m.id} onClick={() => setMethod(m.id)}
                                                className={`p-4 rounded-xl border-2 text-left transition ${method === m.id ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40" : "border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700"}`}>
                                                <span className="block font-semibold text-gray-900 dark:text-white">{t(m.name)}</span>
                                                {m.provider && <span className="block text-xs text-gray-500 dark:text-gray-400">{m.provider}</span>}
                                                {m.number && <span className="block text-sm text-gray-800 dark:text-gray-200 font-mono font-semibold mt-1">{m.number}</span>}
                                            </button>
                                        ))}
                                        <button type="button" role="radio" aria-checked={method === "card"} disabled={!cardPayments} onClick={() => setMethod("card")}
                                            className={`p-4 rounded-xl border-2 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${method === "card" ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40" : "border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700"}`}>
                                            <span className="flex items-center gap-1.5 font-semibold text-gray-900 dark:text-white"><CreditCard className="h-4 w-4" /> {t("Mastercard / Visa")}</span>
                                            <span className="block text-xs text-gray-500 dark:text-gray-400">{cardPayments ? t("Pay online with WaafiPay") : t("Coming soon")}</span>
                                        </button>
                                    </div>

                                    {method === "card" && (
                                        <div className="mt-4 p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-sm text-blue-900 dark:text-blue-200">
                                            <p className="flex items-center gap-2 font-semibold"><Lock className="h-4 w-4" /> {t("Secure card payment")}</p>
                                            <p className="mt-1">{course
                                                ? t("You'll enter your card details on WaafiPay's secure page. They never reach Samaale Academy. The course opens as soon as the payment is approved, with no waiting for an admin.")
                                                : t("You'll enter your card details on WaafiPay's secure page. They never reach Samaale Academy. Your plan starts as soon as the payment is approved, with no waiting for an admin.")}</p>
                                        </div>
                                    )}

                                    {chosen && (chosen.number ? (
                                        <div className="mt-4 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/60 text-sm space-y-2">
                                            <div className="flex items-center justify-between gap-3">
                                                <span className="text-gray-500 dark:text-gray-400">{t("Send to ({{name}})", { name: chosen.provider ? `${chosen.name}, ${chosen.provider}` : chosen.name })}</span>
                                                <span className="flex items-center gap-1 font-mono font-semibold text-gray-900 dark:text-white">{chosen.number} <CopyButton text={chosen.number} /></span>
                                            </div>
                                            <div className="flex items-center justify-between gap-3">
                                                <span className="text-gray-500 dark:text-gray-400">{t("Account name")}</span>
                                                <span className="font-semibold text-gray-900 dark:text-white">{chosen.accountName || accountName}</span>
                                            </div>
                                            <div className="flex items-center justify-between gap-3">
                                                <span className="text-gray-500 dark:text-gray-400">{t("Amount")}</span>
                                                <span className="font-semibold text-gray-900 dark:text-white">{formatPrice(plan.price)}</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="mt-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-sm text-amber-900 dark:text-amber-200">{t("Message us on WhatsApp for the {{name}} number, then come back and tell us about your payment.", { name: chosen.name })}<a href={whatsappLink(t("Hello! I want to pay {{amount}} for the {{plan}} with {{method}}. Which number should I send to?", { amount: formatPrice(plan.price), plan: course ? t("{{course}} course", { course: plan.name }) : t(plan.name), method: chosen.name }))}
                                                target="_blank" rel="noreferrer" className="mt-3 flex w-fit items-center gap-2 px-4 py-2 rounded-lg bg-green-500 hover:bg-green-600 text-white font-semibold">
                                                <BsWhatsapp className="h-4 w-4" /> {t("Ask on WhatsApp")}</a>
                                        </div>
                                    ))}
                                </div>

                                {method !== "card" && <div className="space-y-4">
                                    <div>
                                        <h2 className="font-bold text-gray-900 dark:text-white">{t("2. Tell us about your payment")}</h2>
                                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t("EVC Plus messages don't include a transaction ID, so we match your number, the amount and the time with our records.")}</p>
                                    </div>

                                    <TextAreaField label={t("Paste your confirmation SMS")} id="sms" rows={3} value={sms} onChange={(e) => pasteSms(e.target.value)}
                                        placeholder="[-EVCPLUS-] $0.5 ayaad uwareejisay … Tar: 04/10/26 17:02:37, …"
                                        hint={t("Recommended: we fill in the details below from the message. You can also type them yourself.")} />

                                    {read && (read.amount != null || read.date) && (
                                        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 p-4 text-sm text-emerald-900 dark:text-emerald-200">
                                            <p className="flex items-center gap-2 font-semibold"><MessageSquareText className="h-4 w-4" /> {t("From your SMS")}</p>
                                            <p className="mt-1">
                                                {[read.amount != null && formatPrice(read.amount), read.recipient && `to ${read.recipient}`,
                                                    read.date && read.time && `on ${formatSomaliTime(somaliMoment(read.date, read.time))}`].filter(Boolean).join(" ")}
                                            </p>
                                        </div>
                                    )}
                                    {warnings.map((warning) => (
                                        <p key={warning} className="flex gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 p-3 text-sm text-amber-900 dark:text-amber-200">
                                            <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" /> {warning}
                                        </p>
                                    ))}

                                    <TextField label={t("Phone number you paid from")} required type="tel" id="phone" value={phone} onChange={(e) => setPhone(e.target.value)}
                                        placeholder="61 234 5678" autoComplete="tel" />
                                    <div className="grid sm:grid-cols-3 gap-4">
                                        <TextField label={t("Amount sent ($)")} required type="number" id="amount" min="0" step="0.01" value={amount}
                                            onChange={(e) => setAmount(e.target.value)} placeholder={String(plan.price)} />
                                        <TextField label={t("Date")} required type="date" id="paidDate" max={somaliToday()} value={date} onChange={(e) => setDate(e.target.value)} />
                                        <TextField label={t("Time")} required type="time" id="paidTime" step="1" value={time} onChange={(e) => setTime(e.target.value)} />
                                    </div>
                                    <p className="-mt-2 text-xs text-gray-500 dark:text-gray-400">{t("Use the date and time shown after \"Tar:\" in your SMS (Somalia time).")}</p>
                                    <TextField label={t("Reference or transaction ID")} id="reference" value={reference}
                                        onChange={(e) => setReference(e.target.value.toUpperCase())} placeholder={t("Only if your message has one")} autoComplete="off" />
                                </div>}

                                {error && <Alert onClose={() => setError("")}>{error}</Alert>}

                                <PrimaryButton type="submit" loading={busy} loadingText={method === "card" ? t("Opening the secure page…") : t("Submitting…")} className="w-full">
                                    {method === "card" ? <><CreditCard className="h-5 w-5" /> {t("Pay {{amount}} by card", { amount: formatPrice(plan.price) })}</> : t("I've paid — submit for confirmation")}
                                </PrimaryButton>
                                {!course && summary.current && (
                                    <p className="text-xs text-center text-gray-500 dark:text-gray-400">{t("Current plan: {{plan}} ({{time}} left)", { plan: t(summary.current.planName), time: timeLeft(summary.current.expiresAt) })}</p>
                                )}
                            </form>
                        )}
                    </section>
                </div>
            </div>
        </AccentProvider>
    );
};

export default Checkout;
