import mongoose from "mongoose"

// Single-use codes required to request an admin account (format: ADM-XXXX-XXXX-XXXX-XXXX; older ADM-XXXX-XXXX codes still work)
const inviteSchema = new mongoose.Schema(
    {
        code: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users"
        },
        expiresAt: {
            type: Date,
            default: null
        },
        usedByEmail: {
            type: String,
            default: null
        },
        usedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
)

const inviteTable = mongoose.model("admin_invites", inviteSchema)
export default inviteTable;
