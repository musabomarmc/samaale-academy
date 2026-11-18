import onlineCourseTable from "../models/onlineCourse.model.js";
import applicationTable from "../models/application.model.js";
import { QUESTION_TYPES } from "../models/quiz.model.js";
import { feeDue } from "../controllers/onlineFees.controller.js";

// Shared by quizzes and assignments: reading the questions a teacher wrote, grading answers, and who may see what.

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
export const isId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ""));
export const MAX_QUESTIONS = 100;
const TRUE_FALSE = ["True", "False"];

/**
 * Checks the questions. Each: { type: "mcq" | "tf", text, options (mcq: 2–6), answer (index), points (0–100),
 * seconds (quizzes only: 5–600) }. Returns { questions } or { error }.
 */
export const readQuestions = (list, { timed = false } = {}) => {
    const questions = [];
    for (const [i, q] of (Array.isArray(list) ? list : []).entries()) {
        const n = i + 1;
        const type = QUESTION_TYPES.includes(q?.type) ? q.type : "mcq";
        const body = text(q?.text, 600);
        if (!body) return { error: `Question ${n} needs its question text` };
        let options = type === "tf" ? TRUE_FALSE : (Array.isArray(q?.options) ? q.options : []).map((o) => text(o, 200));
        // blank answers are dropped; the correct answer keeps pointing at the same text
        let answer = Number(q?.answer);
        if (type === "mcq") {
            const kept = options.map((o, k) => ({ o, k })).filter((x) => x.o);
            answer = kept.findIndex((x) => x.k === answer);
            options = kept.map((x) => x.o);
            if (options.length < 2 || options.length > 6) return { error: `Question ${n} needs 2 to 6 answers` };
        }
        if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) return { error: `Choose the correct answer for question ${n}` };
        const points = Number(q?.points ?? 1);
        if (!Number.isFinite(points) || points < 0 || points > 100) return { error: `Question ${n}: points must be 0 to 100` };
        const question = { type, text: body, options, answer, points: Math.round(points * 100) / 100 };
        if (timed) {
            const seconds = Number(q?.seconds ?? 30);
            if (!Number.isInteger(seconds) || seconds < 5 || seconds > 600) return { error: `Question ${n}: the time must be 5 to 600 seconds` };
            question.seconds = seconds;
        }
        if (isId(q?._id)) question._id = q._id;
        questions.push(question);
    }
    if (!questions.length) return { error: "Add at least one question" };
    if (questions.length > MAX_QUESTIONS) return { error: `Up to ${MAX_QUESTIONS} questions` };
    return { questions };
};

export const totalPoints = (questions) => Math.round(questions.reduce((n, q) => n + (q.points || 0), 0) * 100) / 100;

// Grades a full set of answers ([{ q, choice }]); a question with no answer earns 0
export const grade = (questions, answers) => {
    const chosen = new Map((answers || []).map((a) => [a.q, a.choice]));
    const results = questions.map((question, q) => {
        const choice = chosen.has(q) ? chosen.get(q) : null;
        const correct = choice !== null && choice === question.answer;
        return { q, choice, correct, points: correct ? question.points : 0 };
    });
    return { results, score: Math.round(results.reduce((n, r) => n + r.points, 0) * 100) / 100, total: totalPoints(questions) };
};

// A question as a student sees it before the answer may be shown
export const publicQuestion = (q, index) => ({ index, type: q.type, text: q.text, options: q.options, points: q.points, ...(q.seconds && { seconds: q.seconds }) });

// The course, if this staff member may manage it (admins: any; teachers: theirs)
export const staffCourse = async (account, courseId) => {
    if (!isId(courseId)) return null;
    const course = await onlineCourseTable.findById(courseId, "title teachers").lean();
    if (!course) return null;
    return account.role === "admin" || course.teachers.some((t) => String(t) === String(account._id)) ? course : null;
};

// The student's open place in the course (approved or completed, fee settled), or null
export const studentPlace = async (studentId, courseId) => {
    const place = await applicationTable.findOne({ course: courseId, student: studentId, status: { $in: ["approved", "completed"] } }, "status fee").lean();
    return place && !feeDue(place) ? place : null;
};

// The students to tell about a new quiz or assignment: everyone currently studying the course
export const courseStudents = (courseId) => applicationTable.distinct("student", { course: courseId, status: "approved" });
