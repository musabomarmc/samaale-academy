import notificationTable from "../models/notification.model.js";
import userTable from "../models/auth.model.js";

// In-app notifications (the navbar bell). Never throws: a failed notification must not fail the action that caused it.
export const inform = async (users, { type = "message", title, body = "", link = "" }) => {
    const ids = [...new Set((Array.isArray(users) ? users : [users]).filter(Boolean).map(String))];
    if (!ids.length || !title) return;
    try {
        await notificationTable.insertMany(ids.map((user) => ({ user, type, title: title.slice(0, 160), body: body.slice(0, 600), link })));
    } catch (error) {
        console.error("Could not save notification:", error.message);
    }
};

// Every active admin
export const informAdmins = async (message) => {
    const admins = await userTable.find({ role: "admin", status: "active" }, "_id").lean().catch(() => []);
    return inform(admins.map((a) => a._id), message);
};
