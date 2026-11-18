import quizTable, { quizAttemptTable } from "../models/quiz.model.js";
import userTable from "../models/auth.model.js";
import { phaseAt, ANSWER_GRACE_MS, RESUME_SECONDS, quizLengthSeconds } from "../utils/quizClock.js";
import { readQuestions, totalPoints, publicQuestion, staffCourse, studentPlace, courseStudents, isId } from "../utils/assessments.js";
import { inform } from "../utils/notify.js";
import { serverError } from "../utils/http.js";

// Course quizzes: live, synchronized tests (utils/quizClock.js). Staff build, schedule and run them; students join
// the quiz room, where each answer is saved the moment it is chosen.

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const NOT_FOUND = { success: false, message: "Quiz not found" };
const CONNECTED_MS = 15000;

const readQuiz = (body) => {
    const title = text(body.title, 140);
    if (title.length < 2) return { error: "Give the quiz a title" };
    const prepSeconds = Number(body.prepSeconds ?? 30), gapSeconds = Number(body.gapSeconds ?? 5);
    if (!Number.isInteger(prepSeconds) || prepSeconds < 5 || prepSeconds > 600) return { error: "The get-ready countdown must be 5 to 600 seconds" };
    if (!Number.isInteger(gapSeconds) || gapSeconds < 2 || gapSeconds > 60) return { error: "The countdown between questions must be 2 to 60 seconds" };
    const scheduledFor = body.scheduledFor ? new Date(body.scheduledFor) : null;
    if (scheduledFor && isNaN(scheduledFor)) return { error: "Check the quiz date and time" };
    const { questions, error } = readQuestions(body.questions, { timed: true });
    if (error) return { error };
    return { values: { title, description: text(body.description, 1500), prepSeconds, gapSeconds, scheduledFor, questions } };
};

// The quiz for a staff member who manages its course
const staffQuiz = async (req) => {
    const quiz = isId(req.params.id) ? await quizTable.findById(req.params.id) : null;
    if (!quiz) return null;
    return (await staffCourse(req.account, quiz.course)) ? quiz : null;
};

// The student's answer record for a quiz, created once (by quiz + student only, backed by a unique index)
const ensureAttempt = (quiz, student) =>
    quizAttemptTable.updateOne({ quiz: quiz._id, student }, { $setOnInsert: { course: quiz.course, answers: [], score: 0 } }, { upsert: true })
        .catch((error) => { if (error.code !== 11000) throw error; });

// A live quiz whose timeline has run out is finished
const settle = async (quiz) => {
    if (quiz.status === "live" && phaseAt(quiz).type === "done") {
        quiz.status = "finished";
        quiz.endedAt = new Date();
        await quizTable.updateOne({ _id: quiz._id, status: "live" }, { $set: { status: "finished", endedAt: quiz.endedAt } });
    }
    return quiz;
};

const summary = (quiz, stats) => ({
    _id: quiz._id, course: quiz.course, title: quiz.title, description: quiz.description, status: quiz.status, scheduledFor: quiz.scheduledFor,
    prepSeconds: quiz.prepSeconds, gapSeconds: quiz.gapSeconds, questionCount: quiz.questions.length, totalPoints: totalPoints(quiz.questions),
    lengthSeconds: quizLengthSeconds(quiz), startedAt: quiz.live?.startedAt, endedAt: quiz.endedAt, stopped: quiz.stopped, ...(stats && { stats })
});

// ---------- staff ----------

// GET /api/online/quizzes?course=
export const list_quizzes = async (req, res) => {
    try {
        const course = await staffCourse(req.account, req.query.course);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const quizzes = await quizTable.find({ course: course._id }).sort({ createdAt: -1 });
        await Promise.all(quizzes.map(settle));
        const stats = await quizAttemptTable.aggregate([
            { $match: { quiz: { $in: quizzes.map((q) => q._id) }, "answers.0": { $exists: true } } },
            { $group: { _id: "$quiz", students: { $sum: 1 }, score: { $sum: "$score" } } }
        ]);
        const statOf = Object.fromEntries(stats.map((s) => [String(s._id), s]));
        return res.json({
            success: true, course: { _id: course._id, title: course.title },
            data: quizzes.map((q) => {
                const s = statOf[String(q._id)];
                const total = totalPoints(q.questions);
                return summary(q, { students: s?.students || 0, average: s && total ? Math.round((s.score / s.students / total) * 100) : null });
            })
        });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/quizzes/:id — the whole quiz, answers included (staff)
export const get_quiz = async (req, res) => {
    try {
        const quiz = await staffQuiz(req);
        if (!quiz) return res.status(404).json(NOT_FOUND);
        return res.json({ success: true, data: { ...summary(quiz), questions: quiz.questions } });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/quizzes  { course, title, description, prepSeconds, gapSeconds, scheduledFor, questions }
export const create_quiz = async (req, res) => {
    try {
        const course = await staffCourse(req.account, req.body.course);
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        const { values, error } = readQuiz(req.body);
        if (error) return res.status(400).json({ success: false, message: error });
        const quiz = await quizTable.create({ ...values, course: course._id, createdBy: req.account._id });
        return res.status(201).json({ success: true, message: "Quiz saved as a draft", data: summary(quiz) });
    } catch (error) {
        return serverError(res, error);
    }
};

// PUT /api/online/quizzes/:id — only before it has started
export const update_quiz = async (req, res) => {
    try {
        const quiz = await staffQuiz(req);
        if (!quiz) return res.status(404).json(NOT_FOUND);
        if (!["draft", "ready"].includes(quiz.status)) return res.status(400).json({ success: false, message: "A quiz cannot be changed once it has started" });
        const { values, error } = readQuiz(req.body);
        if (error) return res.status(400).json({ success: false, message: error });
        Object.assign(quiz, values);
        await quiz.save();
        return res.json({ success: true, message: "Quiz saved", data: summary(quiz) });
    } catch (error) {
        return serverError(res, error);
    }
};

// DELETE /api/online/quizzes/:id — with its results
export const delete_quiz = async (req, res) => {
    try {
        const quiz = await staffQuiz(req);
        if (!quiz) return res.status(404).json(NOT_FOUND);
        if (quiz.status === "live") return res.status(400).json({ success: false, message: "Stop the quiz before deleting it" });
        await quizAttemptTable.deleteMany({ quiz: quiz._id });
        await quiz.deleteOne();
        return res.json({ success: true, message: "Quiz deleted" });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/quizzes/:id/control  { action: publish | unpublish | start | pause | resume | stop }
export const control_quiz = async (req, res) => {
    const { action } = req.body;
    try {
        const quiz = await staffQuiz(req);
        if (!quiz) return res.status(404).json(NOT_FOUND);
        await settle(quiz);
        const now = new Date();
        const phase = phaseAt(quiz, now);
        const fail = (message) => res.status(400).json({ success: false, message });
        const link = `/online/quiz/${quiz._id}`;
        let message;

        if (action === "publish") {
            if (quiz.status !== "draft") return fail("This quiz is already visible to students");
            quiz.status = "ready";
            message = "Students can now see the quiz";
            inform(await courseStudents(quiz.course), {
                type: "assignment", title: `New quiz: ${quiz.title}`, link,
                body: quiz.scheduledFor ? `Be ready on ${quiz.scheduledFor.toISOString().slice(0, 16).replace("T", " ")} (UTC). Everyone starts together.` : "Your teacher will start it soon. Everyone starts together."
            });
        } else if (action === "unpublish") {
            if (quiz.status !== "ready") return fail("Only a quiz that has not started can be hidden");
            quiz.status = "draft";
            message = "The quiz is hidden from students";
        } else if (action === "start") {
            if (!["draft", "ready"].includes(quiz.status)) return fail("This quiz has already been run");
            quiz.status = "live";
            quiz.live = { startedAt: now, firstAt: new Date(now.getTime() + quiz.prepSeconds * 1000), pausedMs: 0 };
            message = `The quiz starts in ${quiz.prepSeconds} seconds`;
            inform(await courseStudents(quiz.course), { type: "assignment", title: `Quiz starting now: ${quiz.title}`, body: `Join now: question 1 opens in ${quiz.prepSeconds} seconds.`, link });
        } else if (action === "pause") {
            if (quiz.status !== "live" || ["paused", "done"].includes(phase.type)) return fail("The quiz is not running");
            quiz.live.pausedAt = now;
            message = "Quiz paused for everyone";
        } else if (action === "resume") {
            if (phase.type !== "paused") return fail("The quiz is not paused");
            const resumeAt = new Date(now.getTime() + RESUME_SECONDS * 1000);
            quiz.live.pausedMs = (quiz.live.pausedMs || 0) + (resumeAt - quiz.live.pausedAt);
            quiz.live.pausedAt = null;
            quiz.live.resumeAt = resumeAt;
            message = "The quiz continues for everyone";
        } else if (action === "stop") {
            if (quiz.status !== "live") return fail("The quiz is not running");
            quiz.status = "finished";
            quiz.stopped = true;
            quiz.endedAt = now;
            message = "Quiz ended. Unanswered questions count as 0.";
        } else return fail("Unknown action");

        quiz.markModified("live");
        await quiz.save();
        return res.json({ success: true, message, data: summary(quiz) });
    } catch (error) {
        return serverError(res, error);
    }
};

// GET /api/online/quizzes/:id/results — every student's answers and score
export const quiz_results = async (req, res) => {
    try {
        const quiz = await staffQuiz(req);
        if (!quiz) return res.status(404).json(NOT_FOUND);
        await settle(quiz);
        const [attempts, enrolled] = await Promise.all([
            quizAttemptTable.find({ quiz: quiz._id }).populate("student", "fullName avatar email").lean(),
            courseStudents(quiz.course)
        ]);
        const students = await userTable.find({ _id: { $in: enrolled } }, "fullName avatar email").lean();
        const byStudent = new Map(attempts.map((a) => [String(a.student?._id), a]));
        const rows = students.map((s) => {
            const a = byStudent.get(String(s._id));
            return { student: s, took: Boolean(a?.answers.length), score: a?.score || 0, answers: a?.answers || [] };
        }).sort((x, y) => y.score - x.score || x.student.fullName.localeCompare(y.student.fullName));
        const perQuestion = quiz.questions.map((q, i) => {
            const answered = attempts.filter((a) => a.answers.some((x) => x.q === i));
            return { index: i, answered: answered.length, correct: answered.filter((a) => a.answers.find((x) => x.q === i)?.correct).length };
        });
        return res.json({ success: true, data: { quiz: { ...summary(quiz), questions: quiz.questions }, rows, perQuestion } });
    } catch (error) {
        return serverError(res, error);
    }
};

// ---------- the quiz room (students, and staff watching) ----------

// GET /api/online/quizzes/:id/live — the state everyone polls about once a second
export const quiz_live = async (req, res) => {
    try {
        const quiz = isId(req.params.id) ? await quizTable.findById(req.params.id) : null;
        if (!quiz) return res.status(404).json(NOT_FOUND);
        const staff = req.account.role !== "student";
        if (staff ? !(await staffCourse(req.account, quiz.course)) : (quiz.status === "draft" || !(await studentPlace(req.account._id, quiz.course)))) return res.status(404).json(NOT_FOUND);
        await settle(quiz);
        const now = Date.now();
        const phase = phaseAt(quiz, now);
        const current = phase.type === "question" ? phase.index : phase.type === "paused" && phase.at.type === "question" ? phase.at.index : null;
        const data = { serverNow: now, quiz: summary(quiz), phase };

        if (current !== null) data.question = { ...publicQuestion(quiz.questions[current], current), ...(staff && { answer: quiz.questions[current].answer }) };

        if (staff) {
            const [enrolled, attempts] = await Promise.all([
                courseStudents(quiz.course),
                quizAttemptTable.find({ quiz: quiz._id }, "answers lastSeenAt score").lean()
            ]);
            data.room = {
                students: enrolled.length,
                connected: attempts.filter((a) => a.lastSeenAt && now - a.lastSeenAt.getTime() < CONNECTED_MS).length,
                answered: current === null ? 0 : attempts.filter((a) => a.answers.some((x) => x.q === current)).length
            };
        } else {
            // "connected" for the teacher: saved at most every 10 seconds. The record is created by quiz + student only
            // (an upsert with any other condition could create a second record for the same student).
            await ensureAttempt(quiz, req.account._id);
            await quizAttemptTable.updateOne(
                { quiz: quiz._id, student: req.account._id, $or: [{ lastSeenAt: null }, { lastSeenAt: { $lt: new Date(now - 10000) } }] },
                { $set: { lastSeenAt: new Date(now) } }
            );
            const mine = await quizAttemptTable.findOne({ quiz: quiz._id, student: req.account._id }, "answers score").lean();
            const answers = mine?.answers || [];
            data.mine = { answered: answers.length, current: current === null ? null : answers.find((a) => a.q === current)?.choice ?? null };
            // The end: score, and now the correct answers
            if (phase.type === "done") {
                data.mine.score = mine?.score || 0;
                data.review = quiz.questions.map((q, i) => {
                    const a = answers.find((x) => x.q === i);
                    return { ...publicQuestion(q, i), answer: q.answer, choice: a ? a.choice : null, correct: Boolean(a?.correct), earned: a?.points || 0 };
                });
            }
        }
        return res.json({ success: true, data });
    } catch (error) {
        return serverError(res, error);
    }
};

// POST /api/online/quizzes/:id/answer  { question, choice } — saved at once; one answer per question, never changed
export const answer_quiz = async (req, res) => {
    const q = Number(req.body.question), choice = Number(req.body.choice);
    try {
        const quiz = isId(req.params.id) ? await quizTable.findById(req.params.id) : null;
        if (!quiz || quiz.status === "draft" || !(await studentPlace(req.account._id, quiz.course))) return res.status(404).json(NOT_FOUND);
        const question = Number.isInteger(q) ? quiz.questions[q] : null;
        if (!question || !Number.isInteger(choice) || choice < 0 || choice >= question.options.length) return res.status(400).json({ success: false, message: "Choose one of the answers" });
        // The question must be open now (or have closed a moment ago, for answers that were on their way)
        const now = Date.now();
        const open = (p) => p.type === "question" && p.index === q;
        if (!open(phaseAt(quiz, now)) && !open(phaseAt(quiz, now - ANSWER_GRACE_MS))) {
            return res.status(409).json({ success: false, code: "QUESTION_CLOSED", message: "Time is up for this question" });
        }
        const correct = choice === question.answer;
        const points = correct ? question.points : 0;
        await ensureAttempt(quiz, req.account._id);
        const saved = await quizAttemptTable.updateOne(
            { quiz: quiz._id, student: req.account._id, "answers.q": { $ne: q } },
            { $push: { answers: { q, choice, at: new Date(now), correct, points } }, $inc: { score: points }, $set: { lastSeenAt: new Date(now) } }
        );
        if (!saved.modifiedCount) return res.status(409).json({ success: false, code: "ALREADY_ANSWERED", message: "You already answered this question" });
        return res.json({ success: true, message: "Answer saved" });
    } catch (error) {
        return serverError(res, error);
    }
};
