import mongoose from "mongoose"

const fileSchema = new mongoose.Schema(
    {
        filename: String,
        originalName: String,
        mimeType: String,
        size: Number
    },
    { _id: false }
)

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            default: ""
        },
        // Kept for the profile pages; derived from fullName on sign up
        firstName: {
            type: String,
            required: true
        },
        // Not required: Google accounts can have a one-word name
        lastName: {
            type: String,
            default: ""
        },
        username: {
            type: String,
            unique: true,
            sparse: true,
            lowercase: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: true
        },
        // student | teacher | admin (older accounts may still be customer | employee)
        role: {
            type: String,
            default: "student"
        },
        // pending = waiting for an admin (teacher) or super admin (admin) to approve
        status: {
            type: String,
            enum: ["active", "pending", "rejected", "suspended"],
            default: "active"
        },
        emailVerified: {
            type: Boolean
        },
        avatar: {
            type: String
        },
        // Language the person reads the website in ("so" | "en"); their emails are written in it
        language: {
            type: String,
            enum: ["so", "en"]
        },
        permissions: {
            type: [String],
            default: []
        },
        resetCode: {
            type: String,
            default: null
        },
        resetCodeExpires: {
            type: Date,
            default: null
        },

        // Personal & contact details
        dateOfBirth: Date,
        gender: String,
        nationality: String,
        maritalStatus: String,
        phone: String,
        altPhone: String,
        address: String,
        city: String,
        country: String,

        // Learners sign up with just a name, email and password; the academic fields below are kept for older accounts
        student: {
            // Course id the learner said they want to start with (optional)
            interest: String,
            // Which side of the academy an admin created the learner for ("offline" = self-paced courses); others sign up themselves
            side: { type: String, enum: ["online", "offline"] },
            studentId: { type: String, unique: true, sparse: true },
            faculty: String,
            department: String,
            program: String,
            major: String,
            academicYear: String,
            semester: String,
            admissionYear: Number,
            previousSchool: String,
            guardian: {
                name: String,
                relation: String,
                phone: String,
                email: String
            },
            emergencyContact: {
                name: String,
                phone: String
            },
            idDocument: fileSchema
        },

        teacher: {
            employeeId: { type: String, unique: true, sparse: true },
            // Which side of the academy the teacher works on: live Online courses, or the self-paced (Offline) courses.
            // Teachers without a value (older accounts) are online teachers.
            program: { type: String, enum: ["online", "offline"] },
            faculty: String,
            department: String,
            academicTitle: String,
            specialization: String,
            teachingExperience: Number,
            industryExperience: Number,
            officeNumber: String,
            bio: String,
            // Online program: monthly salary in USD and where it is paid
            salary: Number,
            payout: {
                method: String,
                number: String
            },
            courses: { type: [String], default: undefined },
            languages: { type: [String], default: undefined },
            linkedIn: String,
            website: String,
            emergencyContact: {
                name: String,
                relation: String,
                phone: String
            },
            credentials: {
                highestDegree: String,
                fieldOfStudy: String,
                institution: String,
                graduationYear: Number,
                mastersInstitution: String,
                mastersYear: Number,
                phdInstitution: String,
                phdYear: Number,
                researchInterests: String,
                publications: String
            },
            documents: {
                cv: fileSchema,
                degreeCertificate: fileSchema,
                transcript: fileSchema,
                governmentId: fileSchema,
                certifications: { type: [fileSchema], default: undefined },
                samplePublication: fileSchema
            },
            availability: {
                slots: { type: [String], default: undefined }, // "Mon 08:00"
                preferredDays: { type: [String], default: undefined },
                maxHoursPerWeek: Number,
                preferredMode: String
            }
        },

        admin: {
            office: String,
            position: String,
            governmentIdNumber: String,
            requestedAccessLevel: String,
            accessLevel: String, // set when a super admin activates the account
            twoFactorEnabled: Boolean,
            securityQuestion: String,
            securityAnswer: String, // bcrypt hash
            backupEmail: String,
            inviteCode: String
        },

        // When each consent was given
        consents: {
            terms: Date,
            privacy: Date,
            dataProcessing: Date,
            backgroundCheck: Date,
            auditPolicy: Date,
            accuracy: Date
        },

        review: {
            reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
            reviewedAt: Date,
            note: String
        }
    },
    {
        timestamps: true
    }
)

const userTable = mongoose.model("users", userSchema)
export default userTable;
