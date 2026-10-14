import { FileText } from "lucide-react";
import { useT } from "../../../i18n/online.js";

// Lesson notes written in Offline → Courses, shown as formatted text (never as HTML, so nothing typed can run):
//   ## Heading      a heading
//   - item          a bullet list
//   1. item         a numbered list
//   ```             a code block (until the next ``` line)
//   `code`          inline code; **bold** text
//   blank line      a new paragraph
const inline = (line, keyBase) => line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean).map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`")) return <code key={`${keyBase}-${i}`} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-(--ink) dark:bg-slate-800 dark:text-(--ink-dark)">{part.slice(1, -1)}</code>;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={`${keyBase}-${i}`} className="font-semibold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>;
    return part;
});

const blocksOf = (text) => {
    const blocks = [];
    const lines = String(text || "").replace(/\r\n/g, "\n").split("\n");
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.trim().startsWith("```")) {
            const code = [];
            for (i++; i < lines.length && !lines[i].trim().startsWith("```"); i++) code.push(lines[i]);
            blocks.push({ type: "code", text: code.join("\n") });
        } else if (/^#{1,3}\s/.test(line)) blocks.push({ type: "heading", text: line.replace(/^#+\s*/, "") });
        else if (/^\s*[-*]\s+/.test(line)) {
            const last = blocks.at(-1);
            const item = line.replace(/^\s*[-*]\s+/, "");
            if (last?.type === "ul") last.items.push(item); else blocks.push({ type: "ul", items: [item] });
        } else if (/^\s*\d+[.)]\s+/.test(line)) {
            const last = blocks.at(-1);
            const item = line.replace(/^\s*\d+[.)]\s+/, "");
            if (last?.type === "ol") last.items.push(item); else blocks.push({ type: "ol", items: [item] });
        } else if (!line.trim()) blocks.push({ type: "break" });
        else {
            const last = blocks.at(-1);
            if (last?.type === "p") last.lines.push(line); else blocks.push({ type: "p", lines: [line] });
        }
    }
    return blocks.filter((b) => b.type !== "break");
};

const LessonNotes = ({ text }) => {
    const t = useT();
    const blocks = blocksOf(text);
    if (!blocks.length) {
        return (
            <p className="flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <FileText className="h-4 w-4" /> {t("Watch the video for this lesson.")}
            </p>
        );
    }
    return (
        <div className="space-y-4 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
            {blocks.map((b, i) => {
                if (b.type === "heading") return <h4 key={i} className="pt-2 text-lg font-bold text-slate-900 dark:text-white">{inline(b.text, i)}</h4>;
                if (b.type === "code") return <pre key={i} className="overflow-x-auto rounded-xl bg-slate-950 p-4 font-mono text-[13px] leading-relaxed text-slate-100"><code>{b.text}</code></pre>;
                if (b.type === "ul") return <ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-(--solid)">{b.items.map((item, j) => <li key={j}>{inline(item, `${i}-${j}`)}</li>)}</ul>;
                if (b.type === "ol") return <ol key={i} className="list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-(--ink) dark:marker:text-(--ink-dark)">{b.items.map((item, j) => <li key={j}>{inline(item, `${i}-${j}`)}</li>)}</ol>;
                return <p key={i}>{b.lines.map((line, j) => <span key={j}>{j > 0 && <br />}{inline(line, `${i}-${j}`)}</span>)}</p>;
            })}
        </div>
    );
};

export default LessonNotes;
