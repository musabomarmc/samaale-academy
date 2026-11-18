import mongoose from "mongoose"

// One "reset your password" link. Only the SHA-256 hash of the link's token is stored, so a copy of the
// database cannot be used to reset anyone's password. A link works once and expires after RESET_LINK_MINUTES.
const passwordResetSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, index: true },
        tokenHash: { type: String, required: true, unique: true },
        ip: String,
        // MongoDB removes the document once this date passes
        expiresAt: { type: Date, required: true, index: { expires: 0 } }
    },
    {
        timestamps: true
    }
)

const passwordResetTable = mongoose.model("password_resets", passwordResetSchema)
export default passwordResetTable;
