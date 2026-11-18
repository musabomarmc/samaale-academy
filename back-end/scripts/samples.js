// Sample courses, so the course pages can be seen with real content before the first real courses exist.
//   npm run samples:add      → one published sample run of each Online catalog course (8 live courses) and
//                              4 published self-paced courses with written lessons (scripts/sampleSelfPaced.js)
//   npm run samples:remove   → deletes every sample (slugs starting with "sample-") and nothing else
// Restart the server afterwards (npm run dev / pm2 restart samaale) so the self-paced list is reloaded.
// The samples use the catalog content (config/onlineCatalog.js), a schedule starting in the coming weeks, places
// and the suggested monthly price. They have no teacher and no picture (the cards draw a cover for them).
// Remove them before going live, or edit them in Online → Courses and give them a teacher.
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import onlineCourseTable from "../models/onlineCourse.model.js";
import applicationTable from "../models/application.model.js";
import { ONLINE_CATALOG } from "../config/onlineCatalog.js";
import offlineCourseTable from "../models/offlineCourse.model.js";
import userTable from "../models/auth.model.js";
import progressTable from "../models/progress.model.js";
import coursePurchaseTable from "../models/coursePurchase.model.js";
import { SAMPLE_SELF_PACED } from "./sampleSelfPaced.js";

const PREFIX = "sample-";
// One schedule per course: [weeks from now, class days, time, places, availability, language]
const PLAN = [
    [2, ["Sat", "Mon", "Wed"], "18:00 – 20:00", 30, "open", "so"],
    [1, ["Sun", "Tue"], "16:00 – 18:00", 25, "open", "so"],
    [3, ["Sat", "Mon", "Wed"], "19:00 – 21:00", 25, "open", "both"],
    [4, ["Sun", "Tue", "Thu"], "18:00 – 20:00", 20, "open", "both"],
    [5, ["Sat", "Wed"], "20:00 – 22:00", 20, "upcoming", "en"],
    [6, ["Mon", "Thu"], "17:00 – 19:00", 25, "upcoming", "so"],
    [2, ["Fri"], "10:00 – 13:00", 40, "open", "so"],
    [7, ["Sun", "Tue", "Thu"], "19:00 – 21:00", 20, "upcoming", "both"]
];

// Somalia time (UTC+3), at midnight, `weeks` from today
const weeksFromNow = (weeks) => {
    const d = new Date(Date.now() + weeks * 7 * 24 * 60 * 60 * 1000);
    return new Date(`${d.toISOString().slice(0, 10)}T00:00:00+03:00`);
};

const remove = async () => {
    const samples = await onlineCourseTable.find({ slug: { $regex: `^${PREFIX}` } }, "_id title").lean();
    const ids = samples.map((c) => c._id);
    const applications = await applicationTable.countDocuments({ course: { $in: ids } });
    if (applications) {
        console.error(`${applications} application(s) were made to sample courses. Remove them first (Online → Applications), or they would point to deleted courses.`);
        return false;
    }
    const selfPaced = await offlineCourseTable.find({ slug: { $regex: `^${PREFIX}` } }, "slug").lean();
    const slugs = selfPaced.map((c) => c.slug);
    const used = await coursePurchaseTable.countDocuments({ course: { $in: slugs } });
    if (used) {
        console.error(`${used} purchase(s) were made for sample self-paced courses. Remove them first, or they would point to deleted courses.`);
        return false;
    }
    const { deletedCount } = await onlineCourseTable.deleteMany({ _id: { $in: ids } });
    const removedSelfPaced = (await offlineCourseTable.deleteMany({ slug: { $in: slugs } })).deletedCount;
    await progressTable.deleteMany({ course: { $in: slugs } });
    console.log(`Removed ${deletedCount} sample online course(s) and ${removedSelfPaced} sample self-paced course(s). Restart the server to refresh the course list.`);
    return true;
};

const add = async () => {
    let added = 0;
    for (const [i, template] of ONLINE_CATALOG.entries()) {
        const [weeks, days, time, capacity, availability, language] = PLAN[i % PLAN.length];
        const slug = `${PREFIX}${template.id}`;
        if (await onlineCourseTable.exists({ slug })) continue;
        const startDate = weeksFromNow(weeks);
        await onlineCourseTable.create({
            slug,
            template: template.id,
            title: template.title,
            summary: template.summary,
            description: template.description,
            requirements: template.requirements,
            category: template.category,
            level: template.level,
            durationWeeks: template.durationWeeks,
            roadmap: template.roadmap,
            price: template.suggestedPrice,
            capacity,
            availability,
            language,
            published: true,
            schedule: { startDate, endDate: new Date(startDate.getTime() + template.durationWeeks * 7 * 24 * 60 * 60 * 1000), days, time },
            approval: { status: "approved", reviewedAt: new Date(), reviewNote: "Sample course" }
        });
        added += 1;
    }
    // Self-paced samples, credited to the first super admin (or a placeholder id when there is none yet)
    const owner = await userTable.findOne({ role: "admin", "admin.accessLevel": "super_admin" }, "_id").lean();
    let addedSelfPaced = 0;
    for (const course of SAMPLE_SELF_PACED) {
        if (await offlineCourseTable.exists({ slug: course.slug })) continue;
        await offlineCourseTable.create({
            ...course,
            instructor: "Samaale Academy",
            status: "published",
            publishedAt: new Date(),
            review: { note: "Sample course", reviewedAt: new Date() },
            createdBy: owner?._id || new mongoose.Types.ObjectId()
        });
        addedSelfPaced += 1;
    }
    console.log(`Added ${added} sample online course(s) and ${addedSelfPaced} sample self-paced course(s). Restart the server to see the self-paced ones. Remove them with: npm run samples:remove`);
    return true;
};

await connectDB();
const ok = process.argv.includes("--remove") ? await remove() : await add();
await mongoose.disconnect();
process.exit(ok ? 0 : 1);
