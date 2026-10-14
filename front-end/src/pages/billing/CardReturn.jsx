import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { useSubscription } from "../../context/subscription.context.jsx";
import { useApi } from "../../context/api.context.jsx";
import { useT } from "../../i18n/online.js";
import { courses } from "../Courses/courses.js";

const RETRIES = 6;          // WaafiPay can take a few seconds to record an approved payment
const RETRY_EVERY = 3000;

// Where WaafiPay sends learners back after the card page. The server asks WaafiPay itself whether the
// payment was approved; the "result" in the address is only a hint and never starts a plan on its own.
const CardReturn = () => {
    const t = useT();
    const [params] = useSearchParams();
    const ref = params.get("ref") || "";
    const result = params.get("result") || "";
    const { verifyCardPayment, verifyPurchaseCard } = useSubscription();
    const { OnlineRequest } = useApi();
    // "SAF-…" references are Online course fees, "SAC-…" single courses bought; the others are plans
    const isFee = ref.startsWith("SAF-");
    const isCourse = ref.startsWith("SAC-");
    const [courseId, setCourseId] = useState(null);
    const [bought, setBought] = useState(null);
    const [state, setState] = useState("checking"); // checking | approved | failed | processing
    const [message, setMessage] = useState("");
    const [round, setRound] = useState(0);

    useEffect(() => {
        let cancelled = false;
        let timer;
        const check = async (attempt) => {
            const res = isFee ? await OnlineRequest("/fees/card/verify", { body: { ref, result } })
                : isCourse ? await verifyPurchaseCard(ref, result)
                : await verifyCardPayment(ref, result);
            if (cancelled) return;
            if (res.courseId) setCourseId(res.courseId);
            if (res.course) setBought(courses.find((c) => c.id === res.course) || null);
            if (!res.success) {
                setState("failed");
                setMessage(res.message);
            } else if (res.state === "processing" && attempt < RETRIES) {
                timer = setTimeout(() => check(attempt + 1), RETRY_EVERY);
            } else {
                setState(res.state);
                setMessage(res.message || "");
            }
        };
        check(1);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ref, round]);

    const checkAgain = () => {
        setState("checking");
        setRound((n) => n + 1);
    };

    return (
        <div className="max-w-lg mx-auto px-4 py-16 sm:py-24 text-center">
            <div className="rounded-3xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 p-8 sm:p-10 shadow-sm">
                {state === "checking" && (
                    <>
                        <Loader2 className="h-12 w-12 mx-auto animate-spin text-blue-600" />
                        <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{t("Confirming your card payment…")}</h1>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">{t("We're checking with WaafiPay. This takes a few seconds.")}</p>
                    </>
                )}
                {state === "approved" && (
                    <>
                        <CheckCircle2 className="h-14 w-14 mx-auto text-emerald-500" />
                        <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{t("Payment approved")}</h1>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">{message || t("Your plan is active.")} {t("We've also sent you an email.")}</p>
                        {isFee ? (
                            <div className="mt-6 flex justify-center">
                                <Link to={courseId ? `/online/classroom/${courseId}` : "/online/classroom"} className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">{t("Open my classroom")}</Link>
                            </div>
                        ) : isCourse ? (
                            <div className="mt-6 flex justify-center">
                                <Link to={bought?.courseLink || "/my-courses"} className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">{t("Start learning")}</Link>
                            </div>
                        ) : <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
                            <Link to="/courses" className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">{t("Start learning")}</Link>
                            <Link to="/my-plan" className="px-6 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 font-semibold hover:bg-gray-50 dark:hover:bg-gray-800">{t("View my plan")}</Link>
                        </div>}
                    </>
                )}
                {state === "processing" && (
                    <>
                        <Clock className="h-12 w-12 mx-auto text-amber-500" />
                        <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{t("Still waiting for WaafiPay")}</h1>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">{isFee ? t("If you completed the payment, it can take a moment to be confirmed. No money is lost: you can check again now or later.") : t("If you completed the payment, it can take a moment to be confirmed. No money is lost: you can check again now or later from \"My plan\".")}</p>
                        <button type="button" onClick={checkAgain} className="mt-6 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">{t("Check again")}</button>
                    </>
                )}
                {state === "failed" && (
                    <>
                        <XCircle className="h-14 w-14 mx-auto text-red-500" />
                        <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{t("Payment not completed")}</h1>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">{message || t("The card payment was not completed.")} {t("You can try again, or pay by mobile money.")}</p>
                        <Link to={isFee ? "/online/my-applications" : isCourse ? "/pricing#courses" : "/pricing"} className="inline-block mt-6 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">{isFee ? t("Back to my applications") : isCourse ? t("Back to courses") : t("Back to plans")}</Link>
                    </>
                )}
            </div>
        </div>
    );
};

export default CardReturn;
