import mongoose from "mongoose"

// Audit trail of admin sign-in attempts
const loginLogSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users",
            default: null
        },
        identifier: String,
        role: String,
        ip: String,
        userAgent: String,
        success: Boolean,
        reason: String
    },
    {
        timestamps: true
    }
)

const loginLogTable = mongoose.model("login_logs", loginLogSchema)
export default loginLogTable;
