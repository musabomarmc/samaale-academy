import mongoose from "mongoose"

// One-time codes for sign-up verification, passwordless sign-in and admin 2FA
const otpSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            lowercase: true
        },
        purpose: {
            type: String,
            enum: ["signup", "login", "two_factor", "reset"],
            required: true
        },
        codeHash: {
            type: String,
            required: true
        },
        attempts: {
            type: Number,
            default: 0
        },
        lastSentAt: {
            type: Date,
            required: true
        },
        // MongoDB removes the document once this date passes
        expiresAt: {
            type: Date,
            required: true,
            index: { expires: 0 }
        }
    }
)

otpSchema.index({ email: 1, purpose: 1 }, { unique: true });

const otpTable = mongoose.model("otps", otpSchema)
export default otpTable;
