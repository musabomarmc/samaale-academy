import mongoose from "mongoose"

// Messages sent through the public contact form
const contactSchema = new mongoose.Schema(
    {
        email: { type: String, required: true, lowercase: true, trim: true },
        subject: { type: String, required: true, trim: true },
        message: { type: String, required: true },
        user: { type: mongoose.Schema.Types.ObjectId, ref: "users", default: null },
        ip: String,
        read: { type: Boolean, default: false }
    },
    {
        timestamps: true
    }
)

const contactTable = mongoose.model("contact_messages", contactSchema)
export default contactTable;
