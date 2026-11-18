import assignmentTable, { submissionTable } from "../models/assignment.model.js";
import userTable from "../models/auth.model.js";
import quizTable, { quizAttemptTable } from "../models/quiz.model.js";
import { phaseAt } from "../utils/quizClock.js";
import { readQuestions, totalPoints, publicQuestion, grade, staffCourse, studentPlace, courseStudents, isId } from "../utils/assessments.js";
import { inform } from "../utils/notify.js";
import { serverError } from "../utils/http.js";

// Course assignments: each student works alone, any time between the start time and the end time (hours or days).
// They can move between questions, leave and come back, and change answers until they hand in; at the end time what
// they answered is handed in automatically. With no end time they may leave and come back only if the teacher allows it.

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const NOT_FOUND = { success: false, message: "Assignment not found" };
// A date in messages and notifications (Somalia time)
const when = (date) => `${new Date(new Date(date).getTime() + 3 * 3600000).toISOString().slice(0, 16).replace("T", " ")} (Somalia time)`;
// An answer sent just before the time ran out may arrive a moment late
const GRACE_MS = 5000;

const readAssignment = (body) => {
    const title = text(body.title, 140);
    if (title.length < 2) return { error: "Give the assignment a title" };
    const startsAt = body.startsAt ? new Date(body.startsAt) : null;
    const endsAt = body.endsAt ? new Date(body.endsAt) : null;
    if ((startsAt && isNaN(startsAt)) || (endsAt && isNaN(endsAt))) return { error: "Check the start and end times" };
    if (startsAt && endsAt && endsAt <= startsAt) return { error: "The end time must be after the start time" };
    const { questions, error } = readQuestions(body.questions);
    if (error) return { error };
    return { values: { title, instructions: text(body.instructions, 3000), startsAt, endsAt, allowResume: body.allowResume !== false, questions } };
};

const summary = (a, extra) => ({
    _id: a._id, course: a.course, title: a.title, instructions: a.instructions, status: a.status, startsAt: a.startsAt, endsAt: a.endsAt,
    allowResume: a.allowResume, questionCount: a.questions.length, totalPoints: totalPoints(a.questions), createdAt: a.createdAt, ...extra
});

const staffAssignment = async (req) => {
    const a = isId(req.params.id) ? await assignmentTable.findById(req.params.id) : null;
    if (!a) return null;
    return (await staffCourse(req.account, a.course)) ? a : null;
};

// Hands in a submission: grades what was saved (unanswered = 0)
const finalize = async (assignment, submission, auto) => {
    const { results, score, total } = grade(assignment.questions, submission.answers);
    Object.assign(submission, { results, score, total, submittedAt: new Date(), autoSubmitted: auto });
    await submissionTable.updateOne({ _id: submission._id, submittedAt: null }, { $set: { results, score, total, submittedAt: submission.submittedAt, autoSubmitted: auto } });
    return submission;
};

// An open submission is handed in automatically once the end time has passed (the assignment's current end time:
// if the teacher moves it later, students still working get the extra time) or the assignment is closed
const settle = async (assignment, submission, now = Date.now()) => {
    if (!submission || submission.submittedAt) return submission;
    if ((assignment.endsAt && now > assignment.endsAt.getTime() + GRACE_MS) || assignment.status === "closed") return finalize(assignment, submission, true);
    return submission;
};
// Not open yet / already over
const notYet = (a, now = Date.now()) => Boolean(a.startsAt && now < a.startsAt.getTime());
const over = (a, now = Date.now()) => a.status === "closed" || Boolean(a.endsAt && now > a.endsAt.getTime());

// ---------- staff ----------

// GET /api/online/assignments?course=
export const list_assignments = async (req, res) => {
    try {
        const course = await staffCourse(req.account, req.query.course);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const assignments = await assignmentTable.find({ course: course._id }).sort({ createdAt: -1 });
        const stats = await submissionTable.aggregate([
            { $match: { assignment: { $in: assignments.map((a) => a._id) } } },
            { $group: { _id: "$assignment", started: { $sum: 1 }, submitted: { $sum: { $cond: [{ $ne: ["$submittedAt", null] }, 1, 0] } }, score: { $sum: { $cond: [{ $ne: ["$submittedAt", null] }, "$score", 0] } } } }
        ]);
        const statOf = Object.fromEntries(stats.map((s) => [String(s._id), s]));
        return res.json({
            success: true, course: { _id: course._id, title: course.title },
            data: assignments.map((a) => {
                const s = statOf[String(a._id)], total = totalPoints(a.questions);
                return summary(a, { stats: { started: s?.started || 0, submitted: s?.submitted || 0, average: s?.submitted && total ? Math.round((s.score / s.submitted / total) * 100) : null } });
            })
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/assignments/:id (staff: with the answers)
export const get_assignment = async (req, res) => {
    try {
        const a = await staffAssignment(req);
        if (!a) return res.status(404).json(NOT_FOUND);
        const started = await submissionTable.countDocuments({ assignment: a._id });
        return res.json({ success: true, data: summary(a, { questions: a.questions, started }) });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/assignments  { course, title, instructions, startsAt, endsAt, allowResume, questions }
export const create_assignment = async (req, res) => {
    try {
        const course = await staffCourse(req.account, req.body.course);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const { values, error } = readAssignment(req.body);
        if (error) return res.status(400).json({ success: false, message: error });
        const a = await assignmentTable.create({ ...values, course: course._id, createdBy: req.account._id });
        return res.status(201).json({ success: true, message: "Assignment saved as a draft", data: summary(a) });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/online/assignments/:id — once students have started, the questions stay as they are (the times can move)
export const update_assignment = async (req, res) => {
    try {
        const a = await staffAssignment(req);
        if (!a) return res.status(404).json(NOT_FOUND);
        const { values, error } = readAssignment(req.body);
        if (error) return res.status(400).json({ success: false, message: error });
        if (await submissionTable.exists({ assignment: a._id })) {
            Object.assign(a, { title: values.title, instructions: values.instructions, startsAt: values.startsAt, endsAt: values.endsAt, allowResume: values.allowResume });
            await a.save();
            return res.json({ success: true, message: "Saved. Students have started, so the questions were kept.", data: summary(a) });
        }
        Object.assign(a, values);
        await a.save();
        return res.json({ success: true, message: "Assignment saved", data: summary(a) });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/online/assignments/:id — with every submission
export const delete_assignment = async (req, res) => {
    try {
        const a = await staffAssignment(req);
        if (!a) return res.status(404).json(NOT_FOUND);
        await submissionTable.deleteMany({ assignment: a._id });
        await a.deleteOne();
        return res.json({ success: true, message: "Assignment deleted" });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/assignments/:id/status  { status: draft | published | closed }
export const set_assignment_status = async (req, res) => {
    const { status } = req.body;
    if (!["draft", "published", "closed"].includes(status)) return res.status(400).json({ success: false, message: "Choose draft, published or closed" });
    try {
        const a = await staffAssignment(req);
        if (!a) return res.status(404).json(NOT_FOUND);
        if (status === "draft" && await submissionTable.exists({ assignment: a._id })) return res.status(400).json({ success: false, message: "Students have started it: close it instead" });
        const was = a.status;
        a.status = status;
        await a.save();
        if (status === "published" && was === "draft") {
            inform(await courseStudents(a.course), {
                type: "assignment", title: `New assignment: ${a.title}`, link: `/online/assignment/${a._id}`,
                body: [a.startsAt && a.startsAt > new Date() ? `Opens ${when(a.startsAt)}.` : "Open now.", a.endsAt ? `Ends ${when(a.endsAt)}.` : "No end time."].join(" ")
            });
        }
        if (status === "closed") {
            const open = await submissionTable.find({ assignment: a._id, submittedAt: null });
            for (const s of open) await finalize(a, s, true);
        }
        return res.json({ success: true, message: status === "published" ? "Students can now do the assignment" : status === "closed" ? "Assignment closed; open work was handed in" : "The assignment is hidden from students", data: summary(a) });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/assignments/:id/results
export const assignment_results = async (req, res) => {
    try {
        const a = await staffAssignment(req);
        if (!a) return res.status(404).json(NOT_FOUND);
        const [submissions, enrolled] = await Promise.all([submissionTable.find({ assignment: a._id }), courseStudents(a.course)]);
        for (const s of submissions) await settle(a, s);
        const students = await userTable.find({ _id: { $in: [...new Set([...enrolled.map(String), ...submissions.map((s) => String(s.student))])] } }, "fullName avatar email").lean();
        const byStudent = new Map(submissions.map((s) => [String(s.student), s]));
        const rows = students.map((st) => {
            const s = byStudent.get(String(st._id));
            return {
                student: st, state: !s ? "not started" : s.submittedAt ? "submitted" : "working",
                startedAt: s?.startedAt, submittedAt: s?.submittedAt, autoSubmitted: s?.autoSubmitted || false,
                score: s?.submittedAt ? s.score : null, results: s?.submittedAt ? s.results : [], answered: s?.answers.length || 0
            };
        }).sort((x, y) => (y.score ?? -1) - (x.score ?? -1) || x.student.fullName.localeCompare(y.student.fullName));
        return res.json({ success: true, data: { assignment: summary(a, { questions: a.questions }), rows } });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- students ----------

const studentAssignment = async (req) => {
    const a = isId(req.params.id) ? await assignmentTable.findById(req.params.id) : null;
    if (!a || a.status === "draft" || !(await studentPlace(req.account._id, a.course))) return null;
    return a;
};

// What the student sees: before starting, the rules; while working, the questions (no answers) and their saved
// answers; after handing in, their result with the correct answers
const view = (a, s) => {
    const base = { assignment: summary(a), serverNow: Date.now() };
    if (!s) return { ...base, state: "new" };
    if (!s.submittedAt) {
        return { ...base, state: "working", startedAt: s.startedAt, deadlineAt: a.endsAt, answers: s.answers, questions: a.questions.map(publicQuestion) };
    }
    return {
        ...base, state: "submitted", submittedAt: s.submittedAt, autoSubmitted: s.autoSubmitted, score: s.score, total: s.total,
        review: a.questions.map((q, i) => {
            const r = s.results.find((x) => x.q === i);
            return { ...publicQuestion(q, i), answer: q.answer, choice: r?.choice ?? null, correct: Boolean(r?.correct), earned: r?.points || 0 };
        })
    };
};

// GET /api/online/assignments/:id/me  (?reopen=1 when the page is opened again)
export const my_assignment = async (req, res) => {
    try {
        const a = await studentAssignment(req);
        if (!a) return res.status(404).json(NOT_FOUND);
        let s = await submissionTable.findOne({ assignment: a._id, student: req.account._id });
        s = await settle(a, s);
        // No time limit and no "continue later": coming back to it hands in what was saved
        if (s && !s.submittedAt && !a.endsAt && !a.allowResume && req.query.reopen === "1") s = await finalize(a, s, true);
        return res.json({ success: true, data: view(a, s) });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/assignments/:id/start
export const start_assignment = async (req, res) => {
    try {
        const a = await studentAssignment(req);
        if (!a) return res.status(404).json(NOT_FOUND);
        if (a.status === "closed") return res.status(400).json({ success: false, message: "This assignment is closed" });
        if (notYet(a)) return res.status(400).json({ success: false, message: `This assignment opens ${when(a.startsAt)}` });
        if (over(a)) return res.status(400).json({ success: false, message: "The end time has passed" });
        const now = new Date();
        await submissionTable.updateOne({ assignment: a._id, student: req.account._id }, { $setOnInsert: { course: a.course, startedAt: now, deadlineAt: a.endsAt, answers: [] } }, { upsert: true })
            .catch((error) => { if (error.code !== 11000) throw error; });
        const s = await settle(a, await submissionTable.findOne({ assignment: a._id, student: req.account._id }));
        return res.json({ success: true, data: view(a, s) });
    } catch (error) {
        return serverError(res, error);
    }
};

const readAnswers = (a, list) => {
    const seen = new Map();
    for (const x of Array.isArray(list) ? list : []) {
        const q = Number(x?.q), choice = Number(x?.choice);
        if (Number.isInteger(q) && a.questions[q] && Number.isInteger(choice) && choice >= 0 && choice < a.questions[q].options.length) seen.set(q, choice);
    }
    return [...seen].map(([q, choice]) => ({ q, choice }));
};

// PUT /api/online/assignments/:id/answers  { answers: [{ q, choice }] } — saved as the student works
export const save_answers = async (req, res) => {
    try {
        const a = await studentAssignment(req);
        if (!a) return res.status(404).json(NOT_FOUND);
        const s = await settle(a, await submissionTable.findOne({ assignment: a._id, student: req.account._id }));
        if (!s) return res.status(400).json({ success: false, message: "Start the assignment first" });
        if (s.submittedAt) return res.status(409).json({ success: false, code: "SUBMITTED", message: "Time is up: your work was handed in", data: view(a, s) });
        s.answers = readAnswers(a, req.body.answers);
        await submissionTable.updateOne({ _id: s._id, submittedAt: null }, { $set: { answers: s.answers } });
        return res.json({ success: true, message: "Saved" });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/assignments/:id/submit  { answers } — hand in
export const submit_assignment = async (req, res) => {
    try {
        const a = await studentAssignment(req);
        if (!a) return res.status(404).json(NOT_FOUND);
        let s = await settle(a, await submissionTable.findOne({ assignment: a._id, student: req.account._id }));
        if (!s) return res.status(400).json({ success: false, message: "Start the assignment first" });
        if (!s.submittedAt) {
            s.answers = readAnswers(a, req.body.answers);
            s = await finalize(a, s, false);
        }
        return res.json({ success: true, message: "Handed in", data: view(a, s) });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/classroom/:courseId/assessments — the quizzes and assignments a student sees in their classroom
export const classroom_assessments = async (req, res) => {
    try {
        if (!isId(req.params.courseId) || !(await studentPlace(req.account._id, req.params.courseId))) return res.status(404).json({ success: false, message: "Course not found" });
        const course = req.params.courseId;
        const [quizzes, assignments] = await Promise.all([
            quizTable.find({ course, status: { $ne: "draft" } }).sort({ createdAt: -1 }),
            assignmentTable.find({ course, status: { $ne: "draft" } }).sort({ createdAt: -1 })
        ]);
        const [attempts, submissions] = await Promise.all([
            quizAttemptTable.find({ quiz: { $in: quizzes.map((q) => q._id) }, student: req.account._id }, "quiz answers score").lean(),
            submissionTable.find({ assignment: { $in: assignments.map((a) => a._id) }, student: req.account._id })
        ]);
        const now = Date.now();
        const quizRows = quizzes.map((q) => {
            const phase = phaseAt(q, now);
            const mine = attempts.find((x) => String(x.quiz) === String(q._id));
            const done = phase.type === "done";
            return {
                _id: q._id, title: q.title, description: q.description, scheduledFor: q.scheduledFor, questionCount: q.questions.length, totalPoints: totalPoints(q.questions),
                state: done ? "finished" : q.status === "live" ? "live" : "upcoming",
                took: Boolean(mine?.answers.length), score: done ? mine?.score ?? 0 : null
            };
        });
        const assignmentRows = [];
        for (const a of assignments) {
            const s = await settle(a, submissions.find((x) => String(x.assignment) === String(a._id)), now);
            assignmentRows.push({
                ...summary(a), state: s?.submittedAt ? "submitted" : s ? "working" : over(a, now) ? "missed" : notYet(a, now) ? "upcoming" : "new",
                score: s?.submittedAt ? s.score : null
            });
        }
        return res.json({ success: true, data: { quizzes: quizRows, assignments: assignmentRows } });
    } catch (error) {
        return serverError(res, error);
    }
};
