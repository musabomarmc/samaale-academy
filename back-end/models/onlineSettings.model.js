import mongoose from "mongoose";

// Settings of the Online program, kept in a single document (key "online").
const onlineSettingsSchema = new mongoose.Schema(
    {
        key: { type: String, default: "online", unique: true },
        attendance: {
            lateAfterMinutes: { type: Number, default: 10 },    // a student who joins later than this is "late"
            lateWeight: { type: Number, default: 1 },            // 1 = late counts as attended, 0.5 = half
            excusedLimit: { type: Number, default: 3 },          // excused absences per course before they count as absent (0 = no limit)
            lowThreshold: { type: Number, default: 75 },         // attendance % under which a student is flagged
            activeWindowDays: { type: Number, default: 14 },     // "active" = attended within this many days
            absenceAlertAfter: { type: Number, default: 3 },     // alert teachers and admins after this many absences in a row (0 = off)
            emailAbsentStudents: { type: Boolean, default: true }
        },
        notifications: {
            emailStudents: { type: Boolean, default: true },     // application decisions, grades, course changes
            emailTeachers: { type: Boolean, default: true },     // course assignments, salary payments
            newLessonAlerts: { type: Boolean, default: true }    // tell enrolled students when a lesson is published
        },
        program: {
            supportEmail: { type: String, default: "" },
            supportWhatsapp: { type: String, default: "" },
            defaultCapacity: { type: Number, default: 0 },
            classTimezone: { type: String, default: "Somalia time (UTC+3)" }
        },
        // Academy-wide: payments, plans, sign-in rules and language. Empty / null values fall back to .env, then to the defaults in config/plans.js.
        platform: {
            defaultLanguage: { type: String, enum: ["auto", "so", "en"], default: "auto" },   // auto = the visitor's browser language
            currency: { type: String, default: "USD" },
            accountName: { type: String, default: "" },
            paymentNumbers: {
                evc: { type: String, default: "" },
                merchant: { type: String, default: "" },
                zaad: { type: String, default: "" },
                sahal: { type: String, default: "" },
                edahab: { type: String, default: "" }
            },
            planPrices: {
                day: { type: Number, default: null },
                weekly: { type: Number, default: null },
                biweekly: { type: Number, default: null },
                monthly: { type: Number, default: null },
                yearly: { type: Number, default: null }
            },
            // Price of each self-paced course bought on its own (null = the default in config/plans.js)
            coursePrices: {
                reactjs: { type: Number, default: null },
                "react-native": { type: Number, default: null },
                nodejs: { type: Number, default: null },
                javascript: { type: Number, default: null }
            },
            trialDays: { type: Number, default: null },
            trialDailyVideos: { type: Number, default: null },
            maxDevices: { type: Number, default: null },
            idleMinutes: { type: Number, default: 0 },          // sign out after this many minutes without using the site (0 = off)
            inactiveDays: { type: Number, default: 0 }          // end device sessions unused for this many days (0 = off)
        },
        // Last time the scheduled jobs did their once-a-month work, e.g. "2026-09"
        jobs: {
            monthlyReport: { type: String, default: "" }
        },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
    },
    { timestamps: true }
);

const onlineSettingsTable = mongoose.model("online_settings", onlineSettingsSchema, "online_settings");
export default onlineSettingsTable;
