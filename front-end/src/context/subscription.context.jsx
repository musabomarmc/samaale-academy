import { createContext, useContext, useEffect, useState } from "react";
import { useApi } from "./api.context.jsx";
import { reportSessionEnd } from "../utils/sessionEvents.js";
import { useLiveRound } from "../utils/liveUpdates.js";
import { languageHeaders, localizeResponse, tr } from "../i18n/online.js";

const SubscriptionContext = createContext(null);

const call = async (url, method = "GET", body) => {
    try {
        const res = await fetch(url, {
            method,
            credentials: "include",
            headers: { ...languageHeaders(), ...(body && { "Content-Type": "application/json" }) },
            body: body ? JSON.stringify(body) : undefined
        });
        const data = await res.json().catch(() => ({}));
        return reportSessionEnd(localizeResponse({ ...data, success: res.ok && data.success !== false, status: res.status }));
    } catch {
        return { success: false, status: 0, message: tr("Could not reach the server. Check your connection.") };
    }
};

let plansCache = null;

// The plan catalog (public) and the signed-in student's plan, trial usage and payments
export const SubscriptionProvider = ({ children }) => {
    const { user } = useApi();
    const [catalog, setCatalog] = useState(plansCache);
    const [summary, setSummary] = useState(null);
    const [loadedFor, setLoadedFor] = useState(null);
    const userId = user?._id;
    // A payment is being checked: ask often, so the plan or course opens as soon as an admin confirms it
    const waiting = !!userId && loadedFor === userId && (summary?.pending?.length > 0 || !!summary?.purchases?.some((p) => p.status === "pending"));
    const live = useLiveRound(waiting);

    const [plansFailed, setPlansFailed] = useState(false);

    const fetchPlans = () =>
        Promise.resolve(call("/api/public/plans")).then((res) => {
            if (res?.success) {
                plansCache = res.data;
                setCatalog(res.data);
            } else setPlansFailed(true);
        }, () => setPlansFailed(true));

    // "Try again" after a failure
    const loadPlans = () => {
        setPlansFailed(false);
        return fetchPlans();
    };

    useEffect(() => {
        if (!plansCache) fetchPlans();
    }, []);

    const refresh = () =>
        call("/api/subscription/me").then((res) => {
            if (res.success) {
                setSummary(res.data);
                setLoadedFor(userId);
            }
            return res;
        });

    useEffect(() => {
        if (userId) refresh();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId, live]);

    const loaded = !!userId && loadedFor === userId;

    const after = async (promise) => {
        const res = await promise;
        if (res.success) await refresh();
        return res;
    };

    const value = {
        plans: catalog?.plans || [],
        // The catalog could not be loaded (server unreachable); reloadPlans tries again
        plansFailed,
        reloadPlans: loadPlans,
        paymentMethods: catalog?.paymentMethods || [],
        accountName: catalog?.accountName || "Samaale Academy",
        // Mastercard / Visa through WaafiPay (only once the academy's WaafiPay account is connected)
        cardPayments: !!catalog?.cardPayments,
        planById: (id) => catalog?.plans.find((plan) => plan.id === id),
        // Single self-paced courses, bought one at a time: { reactjs: 5, … }
        coursePrices: catalog?.coursePrices || {},
        loaded,
        summary: loaded ? summary : null,
        refresh,
        // The free trial starts only when the learner asks, on the course they chose
        startTrial: (course) => after(call("/api/subscription/trial", "POST", { course })),
        addTrialCourse: (course) => after(call("/api/subscription/trial/course", "POST", { course })),
        requestPlan: (body) => after(call("/api/subscription/request", "POST", body)),
        cancelRequest: (id) => after(call(`/api/subscription/request/${id}`, "DELETE")),
        startCardPayment: (plan, discountCode) => call("/api/subscription/card", "POST", { plan, discountCode }),
        verifyCardPayment: (ref, result) => after(call("/api/subscription/card/verify", "POST", { ref, result })),
        // The learner owns this course (bought on its own), or staff
        ownsCourse: (course) => !!summary?.staff || !!summary?.ownedCourses?.includes(course),
        requestPurchase: (body) => after(call("/api/purchases/request", "POST", body)),
        claimFreeCourse: (course) => after(call("/api/purchases/free", "POST", { course })),
        cancelPurchase: (id) => after(call(`/api/purchases/${id}`, "DELETE")),
        startPurchaseCard: (course, discountCode) => call("/api/purchases/card", "POST", { course, discountCode }),
        // The price with a discount code, for the checkout page: { plan } or { course } → { price, originalPrice, label }
        checkDiscount: (code, target) => call("/api/discounts/check", "POST", { code, ...target }),
        verifyPurchaseCard: (ref, result) => after(call("/api/purchases/card/verify", "POST", { ref, result })),
        // Asks the server whether this lesson may be opened (and counts it for the free trial)
        checkAccess: (course, lessonId) => call("/api/subscription/access", "POST", { course, lessonId }),
        issueCertificate: (course) => call(`/api/certificates/${course}`, "POST"),
        myCertificates: () => call("/api/certificates")
    };

    return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useSubscription = () => {
    const context = useContext(SubscriptionContext);
    if (!context) throw new Error("useSubscription must be used within a SubscriptionProvider");
    return context;
};

// "3 days", "5 hours", "45 minutes" left until a date
// eslint-disable-next-line react-refresh/only-export-components
export const timeLeft = (date) => {
    const ms = new Date(date) - Date.now();
    if (ms <= 0) return tr("expired");
    const minutes = Math.floor(ms / 60000);
    const hours = Math.floor(minutes / 60);
    // Whole days are rounded up, so a fresh 7-day plan reads "7 days"
    if (hours >= 48) return tr("{{n}} days", { n: Math.ceil(ms / 86400000) });
    if (hours >= 1) return hours === 1 ? tr("1 hour") : tr("{{n}} hours", { n: hours });
    return minutes <= 1 ? tr("1 minute") : tr("{{n}} minutes", { n: minutes });
};
