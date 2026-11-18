// Creates (or promotes) the first super admin, who can then approve teachers and other admins.
// Usage: npm run create-super-admin -- you@admin.univ.edu "Full Name" "StrongPassword1"
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { connectDB } from "../config/db.js";
import userTable from "../models/auth.model.js";

import { passwordProblem, BCRYPT_ROUNDS } from "../utils/signupValidation.js";

const [email, fullName, password] = process.argv.slice(2);

if (!email || !fullName || !password) {
    console.error('Usage: npm run create-super-admin -- <email> "<full name>" <password (10+ chars, a letter and a number)>');
    process.exit(1);
}
const problem = passwordProblem(password, "admin");
if (problem) {
    console.error(problem);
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
        password: await bcrypt.hash(password, BCRYPT_ROUNDS),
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
console.log("The password was typed on the command line: clear your shell history, or change the password after signing in.");
await mongoose.disconnect();
