import { onlineSettings } from "../utils/onlineSettings.js";

// Subscription plans — the single source of truth (served to the front-end at GET /api/plans).
// Admins can change the prices and the free-trial limits in Online → Settings; plans() applies them.
//
//   days             how long the plan lasts once activated
//   dailyVideoLimit  null = unlimited
//   courseLimit      null = every course; a number = that many courses of the student's choice
//   certificate      completion certificates can be issued while this plan is active

const BASE_PLANS = [
    {
        id: "trial",
        name: "Free Trial",
        price: 0,
        days: 7,
        durationLabel: "1 week (7 days)",
        dailyVideoLimit: 5,
        courseLimit: 1,
        certificate: false,
        materials: false,
        tagline: "Try Samaale Academy free for {{days}} days",
        features: [
            "Access to 1 course of your choice",
            "Watch up to {{videos}} videos per day",
            "Video counter resets every day",
            "Usage tracker on your dashboard",
            "No certificates",
            "No instructor support"
        ]
    },
    {
        id: "day",
        name: "Day Plan",
        price: 0.5,
        days: 1,
        durationLabel: "1 day (24 hours)",
        dailyVideoLimit: null,
        courseLimit: null,
        certificate: true,
        materials: false,
        tagline: "Best for one-day intensive learning",
        features: [
            "Unlimited access to all courses",
            "Watch any lesson without limits",
            "Perfect for quick revision or testing",
            "Certificate of completion included",
            "No instructor support",
            "No download of course materials"
        ]
    },
    {
        id: "weekly",
        name: "Weekly Plan",
        price: 1,
        days: 7,
        durationLabel: "1 week (7 days)",
        dailyVideoLimit: null,
        courseLimit: null,
        certificate: true,
        materials: true,
        tagline: "A full week of unlimited learning",
        features: [
            "Unlimited access to all courses",
            "Watch any lesson without limits",
            "Download course materials",
            "Renew anytime before expiry",
            "Certificate of completion included"
        ]
    },
    {
        id: "biweekly",
        name: "Bi-Weekly Plan",
        price: 1.5,
        days: 14,
        durationLabel: "2 weeks (14 days)",
        dailyVideoLimit: null,
        courseLimit: null,
        certificate: true,
        materials: true,
        tagline: "Save $0.50 compared to two weekly plans",
        features: [
            "Unlimited access to all courses",
            "Watch any lesson without limits",
            "Download course materials",
            "Certificate of completion included",
            "Priority instructor support"
        ]
    },
    {
        id: "monthly",
        name: "Monthly Plan",
        price: 3,
        days: 30,
        durationLabel: "1 month (30 days)",
        dailyVideoLimit: null,
        courseLimit: null,
        certificate: true,
        materials: true,
        popular: true,
        tagline: "Save $1 compared to four weekly plans",
        features: [
            "Unlimited access to all courses",
            "Watch any lesson without limits",
            "Download course materials",
            "Certificate of completion included",
            "Priority instructor support",
            "Monthly progress report"
        ]
    },
    {
        id: "yearly",
        name: "Yearly Plan",
        price: 25,
        days: 365,
        durationLabel: "1 year (365 days)",
        dailyVideoLimit: null,
        courseLimit: null,
        certificate: true,
        materials: true,
        bestValue: true,
        tagline: "Best value — save $11 compared to monthly plan",
        features: [
            "Unlimited access to all courses",
            "Watch any lesson without limits",
            "Download course materials",
            "Certificate of completion included",
            "Priority instructor support",
            "Monthly progress report",
            "Exclusive access to new courses",
            "Job placement assistance",
            "1-on-1 mentoring session"
        ]
    }
];

const money = (n) => `$${n % 1 ? n.toFixed(2) : n}`;
const daysLabel = (days) => (days === 7 ? "1 week (7 days)" : days === 1 ? "1 day (24 hours)" : `${days} days`);

// The plans with the admin's prices and trial limits. Savings taglines are worked out from the current prices.
export const plans = () => {
    const { planPrices, trialDays, trialDailyVideos } = onlineSettings().platform || {};
    const list = BASE_PLANS.map((plan) => {
        const price = planPrices?.[plan.id] ?? plan.price;
        if (plan.id !== "trial") return { ...plan, price };
        const days = trialDays || plan.days;
        const videos = trialDailyVideos || plan.dailyVideoLimit;
        return {
            ...plan, days, dailyVideoLimit: videos, durationLabel: daysLabel(days),
            tagline: plan.tagline.replace("{{days}}", days),
            features: plan.features.map((f) => f.replace("{{videos}}", videos))
        };
    });
    const price = (id) => list.find((p) => p.id === id).price;
    const saving = (id, compared, label) => {
        const plan = list.find((p) => p.id === id);
        const save = Math.round((compared - plan.price) * 100) / 100;
        plan.tagline = save > 0 ? `Save ${money(save)} compared to ${label}` : plan.tagline.replace(/^Save.*/, "Flexible longer access");
    };
    saving("biweekly", price("weekly") * 2, "two weekly plans");
    saving("monthly", price("weekly") * 4, "four weekly plans");
    const yearly = list.find((p) => p.id === "yearly");
    const yearSave = Math.round((price("monthly") * 12 - yearly.price) * 100) / 100;
    yearly.tagline = yearSave > 0 ? `Best value — save ${money(yearSave)} compared to monthly plan` : "Learn all year long";
    return list;
};

export const planById = (id) => plans().find((plan) => plan.id === id);

// Plans whose price an admin may change
export const PRICED_PLAN_IDS = BASE_PLANS.filter((plan) => plan.price > 0).map((plan) => plan.id);

// The built-in prices and trial limits (Settings shows them as placeholders)
export const BASE_PLAN_PRICES = Object.fromEntries(BASE_PLANS.filter((plan) => plan.price > 0).map((plan) => [plan.id, plan.price]));
export const BASE_TRIAL = { days: BASE_PLANS[0].days, dailyVideoLimit: BASE_PLANS[0].dailyVideoLimit };

// Where students send mobile-money payments: the number set in Online → Settings, else PAYMENT_<ID>_NUMBER in .env, else the number here.
const PAYMENT_METHODS = [
    { id: "evc", name: "EVC Plus", provider: "Hormuud Telecom", number: "0612285780" },
    { id: "merchant", name: "EVC Plus Merchant", provider: "Hormuud Telecom", number: "612870" },
    { id: "zaad", name: "Zaad", provider: "Telesom", number: "636773" },
    { id: "sahal", name: "Sahal", provider: "Golis Telecom", number: "60707290" },
    { id: "edahab", name: "eDahab", provider: "Somtel", number: "62285780" }
];

export const PAYMENT_METHOD_IDS = PAYMENT_METHODS.map((method) => method.id);

export const paymentMethods = () => PAYMENT_METHODS
    .map((method) => ({ ...method, number: onlineSettings().platform?.paymentNumbers?.[method.id] || process.env[`PAYMENT_${method.id.toUpperCase()}_NUMBER`] || method.number }))
    .filter((method) => method.number);

export const PAYMENT_ACCOUNT_NAME = () => onlineSettings().platform?.accountName || process.env.PAYMENT_ACCOUNT_NAME || "Samaale Academy";

// The built-in numbers and names (Settings shows them as placeholders)
export const DEFAULT_PAYMENT_METHODS = PAYMENT_METHODS;

// Lessons per course, used to decide when a course is complete (mirror of the front-end catalog).
// Courses created in Offline → Courses are added to these lists while the server runs (utils/selfPacedCourses.js).
export const COURSE_LESSONS = { reactjs: 17, "react-native": 12, nodejs: 6, javascript: 9 };
export const COURSE_NAMES = { reactjs: "React.js", "react-native": "React Native", nodejs: "Node.js", javascript: "JavaScript" };

// Buying one self-paced course with a single payment. Admins set the prices in Online → Settings.
export const BASE_COURSE_PRICES = { reactjs: 5, "react-native": 5, nodejs: 5, javascript: 5 };
// Courses created in Offline → Courses carry their own price (filled in by utils/selfPacedCourses.js)
export const CUSTOM_COURSE_PRICES = {};
export const coursePrices = () => {
    const saved = onlineSettings().platform?.coursePrices || {};
    return { ...Object.fromEntries(Object.entries(BASE_COURSE_PRICES).map(([id, price]) => [id, saved[id] ?? price])), ...CUSTOM_COURSE_PRICES };
};

// The daily video counter resets at midnight, Mogadishu time (UTC+3)
export const todayKey = (date = new Date()) => new Date(date.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
export const nextResetAt = (date = new Date()) => {
    const local = new Date(date.getTime() + 3 * 60 * 60 * 1000);
    const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 1);
    return new Date(midnight - 3 * 60 * 60 * 1000);
};
