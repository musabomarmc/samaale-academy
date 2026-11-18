import mongoose from "mongoose";
import webpush from "web-push";

// Device notifications (Web Push): the notifications of the navbar bell also pop up in the phone's or computer's
// notification area, even when the website is closed. Each browser that said yes is saved in "push_subscriptions".
// Keys: VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY in .env, or (when missing) a pair made once and kept in the database.

const subscriptionSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, index: true },
        endpoint: { type: String, required: true, unique: true },
        keys: { p256dh: { type: String, required: true }, auth: { type: String, required: true } },
        device: { type: String, default: "" }         // e.g. "Chrome on Android", shown in Settings
    },
    { timestamps: true }
);
export const pushSubscriptionTable = mongoose.models.push_subscriptions || mongoose.model("push_subscriptions", subscriptionSchema);

let ready = null;
const setup = () => (ready ??= (async () => {
    let publicKey = process.env.VAPID_PUBLIC_KEY;
    let privateKey = process.env.VAPID_PRIVATE_KEY;
    if (!publicKey || !privateKey) {
        const meta = mongoose.connection.collection("app_meta");
        let saved = await meta.findOne({ _id: "vapid" });
        if (!saved) {
            const keys = webpush.generateVAPIDKeys();
            await meta.updateOne({ _id: "vapid" }, { $setOnInsert: { publicKey: keys.publicKey, privateKey: keys.privateKey } }, { upsert: true });
            saved = await meta.findOne({ _id: "vapid" });
        }
        ({ publicKey, privateKey } = saved);
    }
    const contact = process.env.VAPID_SUBJECT || `mailto:${process.env.CONTACT_EMAIL || process.env.EMAIL || "admin@example.com"}`;
    webpush.setVapidDetails(contact, publicKey, privateKey);
    return publicKey;
})().catch((error) => { ready = null; throw error; }));

export const pushPublicKey = () => setup();

// Sends one notification to every device of these users; devices that unsubscribed are forgotten
export const pushTo = async (userIds, { title, body = "", link = "", type = "message" }) => {
    try {
        if (process.env.NODE_ENV === "test" && !process.env.PUSH_IN_TESTS) return;
        const subs = await pushSubscriptionTable.find({ user: { $in: userIds } }).lean();
        if (!subs.length) return;
        await setup();
        const payload = JSON.stringify({ title, body, url: link || "/notifications", tag: type });
        await Promise.all(subs.map((s) => webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, payload, { TTL: 60 * 60 * 24 })
            .catch((error) => {
                if ([404, 410].includes(error.statusCode)) return pushSubscriptionTable.deleteOne({ _id: s._id });
                console.error("Push failed:", error.statusCode || error.message);
            })));
    } catch (error) {
        console.error("Could not send device notifications:", error.message);
    }
};
