/* eslint-disable react-refresh/only-export-components */
import { ArrowDown, ArrowUp, CircleDot, Clock, Copy, Plus, Star, ToggleLeft, Trash2 } from "lucide-react";
import { inputClass } from "../onlineKit.jsx";
import { useT } from "../../i18n/online.js";

// The questions of a quiz or an assignment. Each: { type: "mcq" | "tf", text, options, answer, points, seconds? }.
// timed = a quiz (each question has its own time). The correct answer is chosen with the circle.

export const blankQuestion = (timed, type = "mcq") => ({
    key: Math.random().toString(36).slice(2), type, text: "",
    options: type === "tf" ? ["True", "False"] : ["", ""], answer: 0, points: 1, ...(timed && { seconds: 30 })
});
// Questions from the server, ready for the editor
export const editableQuestions = (list = [], timed) => list.map((q) => ({ ...q, key: q._id || Math.random().toString(36).slice(2), options: [...q.options], ...(timed && { seconds: q.seconds ?? 30 }) }));
// What is sent back
export const questionsPayload = (list, timed) => list.map((item) => {
    const q = { ...item };
    delete q.key;
    return { ...q, points: Number(q.points || 0), ...(timed && { seconds: Number(q.seconds || 30) }) };
});

const number = "w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";

const QuestionsEditor = ({ questions, onChange, timed = false }) => {
    const t = useT();
    const set = (i, patch) => onChange(questions.map((q, j) => (j === i ? { ...q, ...patch } : q)));
    const move = (i, by) => {
        const next = [...questions];
        [next[i], next[i + by]] = [next[i + by], next[i]];
        onChange(next);
    };
    const total = questions.reduce((n, q) => n + Number(q.points || 0), 0);
    const seconds = questions.reduce((n, q) => n + Number(q.seconds || 0), 0);

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-bold text-gray-900 dark:text-white">{questions.length === 1 ? t("1 question") : t("{{n}} questions", { n: questions.length })}</span>
                <span className="flex gap-3 text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 text-amber-500" /> {t("{{n}} points in all", { n: Math.round(total * 100) / 100 })}</span>
                    {timed && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {t("{{m}} min {{s}} s of questions", { m: Math.floor(seconds / 60), s: seconds % 60 })}</span>}
                </span>
            </div>

            <ol className="space-y-3">
                {questions.map((q, i) => (
                    <li key={q.key} className="rounded-2xl border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/30">
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-900 text-xs font-bold text-white dark:bg-white dark:text-gray-900">{i + 1}</span>
                            <div className="inline-flex rounded-lg bg-white p-0.5 ring-1 ring-gray-200 dark:bg-gray-900 dark:ring-gray-700" role="radiogroup" aria-label={t("Question type")}>
                                {[["mcq", t("Multiple choice"), CircleDot], ["tf", t("True / False"), ToggleLeft]].map(([type, label, Icon]) => (
                                    <button key={type} type="button" role="radio" aria-checked={q.type === type}
                                        onClick={() => q.type !== type && set(i, { type, options: type === "tf" ? ["True", "False"] : ["", ""], answer: 0 })}
                                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${q.type === type ? "bg-blue-600 text-white" : "text-gray-600 hover:text-gray-900 dark:text-gray-300"}`}>
                                        <Icon className="h-3.5 w-3.5" /> {label}
                                    </button>
                                ))}
                            </div>
                            <label className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300">
                                <Star className="h-3.5 w-3.5 text-amber-500" /> {t("Points")}
                                <input type="number" min="0" max="100" step="0.5" required value={q.points} onChange={(e) => set(i, { points: e.target.value })} className={`${number} w-16`} />
                            </label>
                            {timed && (
                                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300">
                                    <Clock className="h-3.5 w-3.5" /> {t("Seconds")}
                                    <input type="number" min="5" max="600" required value={q.seconds} onChange={(e) => set(i, { seconds: e.target.value })} className={`${number} w-16`} />
                                </label>
                            )}
                            <span className="flex">
                                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t("Move up")} className="rounded-lg p-1.5 text-gray-400 hover:bg-white hover:text-gray-700 disabled:opacity-20 dark:hover:bg-gray-800"><ArrowUp className="h-4 w-4" /></button>
                                <button type="button" disabled={i === questions.length - 1} onClick={() => move(i, 1)} aria-label={t("Move down")} className="rounded-lg p-1.5 text-gray-400 hover:bg-white hover:text-gray-700 disabled:opacity-20 dark:hover:bg-gray-800"><ArrowDown className="h-4 w-4" /></button>
                                <button type="button" onClick={() => onChange([...questions.slice(0, i + 1), { ...q, key: Math.random().toString(36).slice(2), _id: undefined, options: [...q.options] }, ...questions.slice(i + 1)])} aria-label={t("Copy question {{n}}", { n: i + 1 })} title={t("Copy")} className="rounded-lg p-1.5 text-gray-400 hover:bg-white hover:text-gray-700 dark:hover:bg-gray-800"><Copy className="h-4 w-4" /></button>
                                {questions.length > 1 && <button type="button" onClick={() => onChange(questions.filter((_, j) => j !== i))} aria-label={t("Remove question {{v0}}", { v0: i + 1 })} className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>}
                            </span>
                        </div>
                        <textarea rows={2} required value={q.text} onChange={(e) => set(i, { text: e.target.value })} placeholder={q.type === "tf" ? t("A statement that is true or false") : t("Question")} aria-label={t("Question {{v0}}", { v0: i + 1 })} className={inputClass} />
                        <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                            {q.options.map((o, k) => (
                                <li key={k} className="flex items-center gap-2">
                                    <input type="radio" name={`correct-${q.key}`} checked={Number(q.answer) === k} onChange={() => set(i, { answer: k })} aria-label={t("Answer {{v0}} is correct", { v0: k + 1 })} className="h-4 w-4 flex-shrink-0 accent-emerald-600" />
                                    {q.type === "tf"
                                        ? <span className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold ${Number(q.answer) === k ? "border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : "border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-300"}`}>{t(o)}</span>
                                        : <input value={o} onChange={(e) => set(i, { options: q.options.map((x, m) => (m === k ? e.target.value : x)) })} placeholder={t("Answer {{v0}}", { v0: k + 1 })} aria-label={t("Question {{v0}} answer {{v1}}", { v0: i + 1, v1: k + 1 })}
                                            className={`${inputClass} py-2 ${Number(q.answer) === k ? "border-emerald-400 dark:border-emerald-700" : ""}`} />}
                                    {q.type === "mcq" && q.options.length > 2 && (
                                        <button type="button" aria-label={t("Remove answer")} onClick={() => set(i, { options: q.options.filter((_, m) => m !== k), answer: Number(q.answer) === k ? 0 : Number(q.answer) > k ? Number(q.answer) - 1 : Number(q.answer) })} className="rounded-lg p-1 text-gray-400 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                                    )}
                                </li>
                            ))}
                        </ul>
                        {q.type === "mcq" && q.options.length < 6 && <button type="button" onClick={() => set(i, { options: [...q.options, ""] })} className="ml-6 mt-2 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">{t("+ Add answer")}</button>}
                    </li>
                ))}
            </ol>

            <div className="grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => onChange([...questions, blankQuestion(timed, "mcq")])} className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-gray-300 py-2.5 text-sm font-semibold text-gray-600 hover:border-blue-400 hover:text-blue-600 dark:border-gray-700 dark:text-gray-300"><Plus className="h-4 w-4" /> {t("Multiple-choice question")}</button>
                <button type="button" onClick={() => onChange([...questions, blankQuestion(timed, "tf")])} className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-gray-300 py-2.5 text-sm font-semibold text-gray-600 hover:border-blue-400 hover:text-blue-600 dark:border-gray-700 dark:text-gray-300"><Plus className="h-4 w-4" /> {t("True / False question")}</button>
            </div>
        </div>
    );
};

export default QuestionsEditor;
