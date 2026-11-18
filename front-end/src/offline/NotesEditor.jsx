import { useRef, useState } from "react";
import { Bold, Code2, Eye, Heading2, List, ListOrdered, PencilLine, SquareCode } from "lucide-react";
import LessonNotes from "./shared/LessonNotes.jsx";
import { useT } from "../i18n/online.js";

// Lesson notes without having to know any formatting rules: toolbar buttons, lists that continue on Enter,
// pasted bullets (•, –, *) turned into list items, pasted code wrapped as a code block, and a Preview tab that shows
// the notes exactly as learners will see them. (Stored as simple text: ## heading, - list, ``` code, **bold**.)

const BULLET = /^\s*[•●◦▪▫‣⁃–—*]\s+/;
// Looks like program code: several lines with brackets, semicolons, tags, keywords or indentation
const looksLikeCode = (text) => {
    const lines = text.split("\n").filter((l) => l.trim());
    if (lines.length < 2) return false;
    const codey = lines.filter((l) => /[{};<>]|=>|^\s{2,}\S|^(import|export|const|let|var|function|def|class|return|if|for|while|print|console\.)\b/.test(l)).length;
    return codey / lines.length >= 0.5;
};
// Tidies pasted text: bullet symbols → "- ", numbered "1)" → "1.", code → a code block
const tidyPaste = (text) => {
    const clean = text.replace(/\r\n/g, "\n").replace(/\t/g, "    ");
    if (!clean.includes("```") && looksLikeCode(clean)) return `\`\`\`\n${clean.replace(/\n+$/, "")}\n\`\`\`\n`;
    return clean.split("\n").map((l) => l.replace(BULLET, "- ").replace(/^(\s*\d+)\)\s+/, "$1. ")).join("\n");
};

const Tool = ({ Icon, label, onClick }) => (
    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={onClick} title={label} aria-label={label}
        className="rounded-lg p-1.5 text-gray-500 transition hover:bg-white hover:text-violet-700 hover:shadow-sm dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-violet-300">
        <Icon className="h-4 w-4" />
    </button>
);

const NotesEditor = ({ value, onChange, className = "" }) => {
    const t = useT();
    const area = useRef(null);
    const [tab, setTab] = useState("write");

    // Replace the selection (or the current lines) and put the cursor back
    const apply = (fn) => {
        const el = area.current;
        if (!el) return;
        const { selectionStart: s, selectionEnd: e } = el;
        const { text, start, end } = fn(value, s, e);
        onChange(text);
        requestAnimationFrame(() => { el.focus(); el.setSelectionRange(start, end); });
    };
    const wrap = (before, after = before, placeholder = "") => apply((v, s, e) => {
        const picked = v.slice(s, e) || placeholder;
        return { text: v.slice(0, s) + before + picked + after + v.slice(e), start: s + before.length, end: s + before.length + picked.length };
    });
    // Apply a prefix to every selected line (toggle off when they all have it)
    const lines = (prefixOf, test) => apply((v, s, e) => {
        const from = v.lastIndexOf("\n", s - 1) + 1;
        const toEnd = v.indexOf("\n", e);
        const to = toEnd === -1 ? v.length : toEnd;
        const block = v.slice(from, to).split("\n");
        const all = block.every((l) => test.test(l));
        const next = block.map((l, i) => (all ? l.replace(test, "") : prefixOf(i) + l.replace(/^(#{1,3}\s|[-*]\s|\d+\.\s)/, ""))).join("\n");
        return { text: v.slice(0, from) + next + v.slice(to), start: from, end: from + next.length };
    });
    const codeBlock = () => apply((v, s, e) => {
        const picked = v.slice(s, e) || t("your code here");
        const lead = s > 0 && v[s - 1] !== "\n" ? "\n" : "";
        const block = `${lead}\`\`\`\n${picked}\n\`\`\`\n`;
        return { text: v.slice(0, s) + block + v.slice(e), start: s + lead.length + 4, end: s + lead.length + 4 + picked.length };
    });

    // Enter in a list continues it; Enter on an empty item ends the list. Tab indents inside code.
    const onKeyDown = (ev) => {
        const el = ev.currentTarget;
        if (ev.key === "Tab" && !ev.shiftKey) {
            ev.preventDefault();
            apply((v, s, e) => ({ text: `${v.slice(0, s)}    ${v.slice(e)}`, start: s + 4, end: s + 4 }));
            return;
        }
        if (ev.key !== "Enter" || ev.shiftKey || el.selectionStart !== el.selectionEnd) return;
        const v = value;
        const s = el.selectionStart;
        const lineStart = v.lastIndexOf("\n", s - 1) + 1;
        const line = v.slice(lineStart, s);
        const bullet = line.match(/^(\s*)([-*])\s+(.*)$/);
        const number = line.match(/^(\s*)(\d+)\.\s+(.*)$/);
        const m = bullet || number;
        if (!m) return;
        ev.preventDefault();
        if (!m[3].trim()) {
            // empty item: end the list
            apply(() => ({ text: v.slice(0, lineStart) + v.slice(s), start: lineStart, end: lineStart }));
            return;
        }
        const next = bullet ? `\n${m[1]}- ` : `\n${m[1]}${Number(m[2]) + 1}. `;
        apply(() => ({ text: v.slice(0, s) + next + v.slice(s), start: s + next.length, end: s + next.length }));
    };
    const onPaste = (ev) => {
        const pasted = ev.clipboardData.getData("text/plain");
        if (!pasted) return;
        const tidy = tidyPaste(pasted);
        if (tidy === pasted) return;
        ev.preventDefault();
        apply((v, s, e) => ({ text: v.slice(0, s) + tidy + v.slice(e), start: s + tidy.length, end: s + tidy.length }));
    };

    return (
        <div className={`overflow-hidden rounded-xl border border-gray-200 bg-white focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-500/10 dark:border-gray-700 dark:bg-gray-900 ${className}`}>
            <div className="flex flex-wrap items-center gap-0.5 border-b border-gray-100 bg-gray-50 px-1.5 py-1 dark:border-gray-800 dark:bg-gray-800/50">
                {tab === "write" && (
                    <>
                        <Tool Icon={Heading2} label={t("Heading")} onClick={() => lines(() => "## ", /^##\s/)} />
                        <Tool Icon={Bold} label={t("Bold")} onClick={() => wrap("**", "**", t("bold text"))} />
                        <span className="mx-1 h-4 w-px bg-gray-200 dark:bg-gray-700" />
                        <Tool Icon={List} label={t("Bullet list")} onClick={() => lines(() => "- ", /^[-*]\s/)} />
                        <Tool Icon={ListOrdered} label={t("Numbered list")} onClick={() => lines((i) => `${i + 1}. `, /^\d+\.\s/)} />
                        <span className="mx-1 h-4 w-px bg-gray-200 dark:bg-gray-700" />
                        <Tool Icon={Code2} label={t("Code in a sentence")} onClick={() => wrap("`", "`", "code")} />
                        <Tool Icon={SquareCode} label={t("Code block")} onClick={codeBlock} />
                    </>
                )}
                <div className="ml-auto flex rounded-lg bg-gray-200/70 p-0.5 dark:bg-gray-800">
                    {[["write", PencilLine, t("Write")], ["preview", Eye, t("Preview")]].map(([key, Icon, label]) => (
                        <button key={key} type="button" onClick={() => setTab(key)} aria-pressed={tab === key}
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${tab === key ? "bg-white text-gray-900 shadow-sm dark:bg-gray-950 dark:text-white" : "text-gray-500 hover:text-gray-800 dark:text-gray-400"}`}>
                            <Icon className="h-3.5 w-3.5" /> {label}
                        </button>
                    ))}
                </div>
            </div>
            {tab === "write" ? (
                <textarea ref={area} rows={6} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} onPaste={onPaste} maxLength={20000}
                    placeholder={t("Write the lesson notes for the learners. Paste text or code: it is formatted for you.")} aria-label={t("Lesson notes")}
                    className="block w-full resize-y bg-transparent px-3.5 py-3 text-[14px] leading-relaxed text-gray-900 outline-none placeholder:text-gray-400 dark:text-gray-100" />
            ) : (
                <div className="min-h-[9rem] px-4 py-3 [--ink:#4c1d95] [--ink-dark:#ddd6fe] [--solid:#7c3aed]">
                    {value.trim() ? <LessonNotes text={value} /> : <p className="text-sm text-gray-400">{t("Nothing to preview yet.")}</p>}
                </div>
            )}
        </div>
    );
};

export default NotesEditor;
