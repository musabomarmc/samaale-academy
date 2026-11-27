import mongoose from "mongoose"

// One document per signed-in device. The session id is inside the JWT, so revoking
// the document signs that device out on its next request.
const sessionSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, index: true },
        sid: { type: String, required: true, unique: true },
        device: String,      // "Chrome on Windows"
        userAgent: String,
        ip: String,
        language: String,    // the website's language on this device (see verifyToken)
        lastSeenAt: { type: Date, default: Date.now },
        // when the password was last typed on this device (sign-in, or "confirm your password" before a risky action)
        // (no default: an older session without it falls back to when it was created)
        reauthAt: Date,
        revokedAt: { type: Date, default: null },
        revokedReason: { type: String, default: null }, // "limit" | "signed_out" | "removed" | "password_changed" | "suspended"
        // Expired sessions clean themselves up
        expiresAt: { type: Date, required: true, index: { expires: 0 } }
    },
    {
        timestamps: true
    }
)

const sessionTable = mongoose.model("sessions", sessionSchema)
export default sessionTable;
