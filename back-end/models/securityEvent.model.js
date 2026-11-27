import mongoose from "mongoose";

// The security log: sign-ins, lockouts, password and 2FA changes, new devices, refused access and every important
// admin action. Written by utils/audit.js only. It is append-only: the app has no way to change or delete an entry
// (the hooks below refuse it), and entries leave only when they are older than SECURITY_LOG_DAYS (default 730 days).
const KEEP_DAYS = Math.max(90, Number(process.env.SECURITY_LOG_DAYS) || 730);

const securityEventSchema = new mongoose.Schema(
    {
        type: { type: String, required: true, index: true },      // "auth.sign_in", "admin.user_role", "access.denied"…
        result: { type: String, enum: ["success", "failure", "info"], default: "success", index: true },
        actor: { type: mongoose.Schema.Types.ObjectId, ref: "users", default: null, index: true },   // who did it
        actorName: String,
        actorRole: String,
        target: { type: mongoose.Schema.Types.ObjectId, ref: "users", default: null, index: true },  // whose account it touched
        identifier: String,                                       // the email / username typed at sign-in
        ip: String,
        device: String,
        method: String,
        path: String,
        status: Number,                                           // the answer's HTTP status (admin actions)
        details: { type: mongoose.Schema.Types.Mixed, default: undefined }
    },
    { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

securityEventSchema.index({ createdAt: -1 });
securityEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: KEEP_DAYS * 24 * 60 * 60 });

// Append-only: no update or delete through the app
// (Mongoose 9: a hook refuses by throwing)
const refuse = function () {
    throw new Error("Security log entries cannot be changed or deleted");
};
for (const op of ["updateOne", "updateMany", "findOneAndUpdate", "replaceOne", "deleteOne", "deleteMany", "findOneAndDelete", "findOneAndReplace"]) {
    securityEventSchema.pre(op, { document: true, query: true }, refuse);
}
securityEventSchema.pre("save", function () {
    if (!this.isNew) throw new Error("Security log entries cannot be changed");
});

const securityEventTable = mongoose.model("security_events", securityEventSchema);
export default securityEventTable;
