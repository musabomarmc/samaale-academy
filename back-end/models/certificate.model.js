import mongoose from "mongoose"

// Certificates of completion; `code` lets anyone verify a certificate at /verify/:code
const certificateSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
        course: { type: String, required: true },          // "reactjs", or "online-<course id>" for an Online course
        courseName: String,                                // Online courses: the title when it was issued
        code: { type: String, required: true, unique: true },
        name: { type: String, required: true }, // learner's name at the time of issue
        issuedAt: { type: Date, default: Date.now }
    }
)

certificateSchema.index({ user: 1, course: 1 }, { unique: true });

const certificateTable = mongoose.model("certificates", certificateSchema)
export default certificateTable;
