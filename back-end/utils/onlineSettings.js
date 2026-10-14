import onlineSettingsTable from "../models/onlineSettings.model.js";

// The Online program's settings, cached in memory so attendance maths, plan prices and payment numbers
// can be read synchronously. Loaded when the online router starts, refreshed every time an admin saves them,
// and re-read every minute so several server processes stay in step.
const DEFAULTS = new onlineSettingsTable().toObject();
delete DEFAULTS._id;

let cache = DEFAULTS;

export const onlineSettings = () => cache;

const merge = (doc) => ({
    ...DEFAULTS, ...doc,
    attendance: { ...DEFAULTS.attendance, ...doc.attendance },
    notifications: { ...DEFAULTS.notifications, ...doc.notifications },
    program: { ...DEFAULTS.program, ...doc.program },
    platform: {
        ...DEFAULTS.platform, ...doc.platform,
        paymentNumbers: { ...DEFAULTS.platform.paymentNumbers, ...doc.platform?.paymentNumbers },
        planPrices: { ...DEFAULTS.platform.planPrices, ...doc.platform?.planPrices },
        coursePrices: { ...DEFAULTS.platform.coursePrices, ...doc.platform?.coursePrices }
    },
    jobs: { ...DEFAULTS.jobs, ...doc.jobs }
});

export const loadOnlineSettings = async () => {
    const doc = await onlineSettingsTable.findOne({ key: "online" }).lean();
    cache = doc ? merge(doc) : DEFAULTS;
    return cache;
};

export const saveOnlineSettings = async (values, by) => {
    await onlineSettingsTable.findOneAndUpdate({ key: "online" }, { ...values, key: "online", updatedBy: by }, { upsert: true, setDefaultsOnInsert: true });
    return loadOnlineSettings();
};

const REFRESH_MS = 60 * 1000;
setInterval(() => loadOnlineSettings().catch(() => {}), REFRESH_MS).unref();
