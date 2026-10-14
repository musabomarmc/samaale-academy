// Creates (or promotes) the first super admin, who can then approve teachers and other admins.
// Usage: npm run create-super-admin -- you@admin.univ.edu "Full Name" "StrongPassword1"
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { connectDB } from "../config/db.js";
import userTable from "../models/auth.model.js";

const [email, fullName, password] = process.argv.slice(2);

if (!email || !fullName || !password || password.length < 10) {
    console.error('Usage: npm run create-super-admin -- <email> "<full name>" <password (10+ chars)>');
    process.exit(1);
}

await connectDB();

const [firstName, ...otherNames] = fullName.trim().split(/\s+/);
const user = await userTable.findOneAndUpdate(
    { email: email.toLowerCase() },
    {
        fullName,
        firstName,
        lastName: otherNames.join(" "),
        email: email.toLowerCase(),
        password: await bcrypt.hash(password, 10),
        role: "admin",
        status: "active",
        emailVerified: true,
        "admin.accessLevel": "super_admin",
        "admin.requestedAccessLevel": "super_admin",
        "admin.twoFactorEnabled": true
    },
    { upsert: true, returnDocument: "after" }
);

console.log(`Super admin ready: ${user.email}`);
await mongoose.disconnect();
