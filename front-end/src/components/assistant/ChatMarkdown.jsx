// Minimal, safe Markdown for chat replies: code blocks, lists, headings, **bold**, *italic*, `code`, links.
// Builds React elements (no innerHTML), so model output can never inject HTML.

const INLINE = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\]]+\]\((https?:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\))/g;

const inline = (text, keyBase) => {
    const out = [];
    let last = 0;
    let match;
    let i = 0;
    INLINE.lastIndex = 0;
    while ((match = INLINE.exec(text))) {
        if (match.index > last) out.push(text.slice(last, match.index));
        const token = match[0];
        const key = `${keyBase}-${i++}`;
        if (match[1]) out.push(<code key={key} className="px-1.5 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700/70 text-[0.85em] font-mono">{token.slice(1, -1)}</code>);
        else if (match[2]) out.push(<strong key={key} className="font-semibold">{token.slice(2, -2)}</strong>);
        else if (match[3]) out.push(<em key={key}>{token.slice(1, -1)}</em>);
        else {
            const label = token.slice(1, token.indexOf("]"));
            const href = match[5];
            out.push(<a key={key} href={href} target={href.startsWith("/") ? undefined : "_blank"} rel="noreferrer" className="underline font-medium text-blue-600 dark:text-sky-400">{label}</a>);
        }
        last = match.index + token.length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
};

// className sets the text size (chat bubbles use the default; the legal pages use larger text)
const ChatMarkdown = ({ text, className = "text-sm" }) => {
    const lines = text.replace(/\r\n/g, "\n").split("\n");
    const blocks = [];
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];

        // ``` code block (also renders while still streaming, before the closing fence)
        if (line.trim().startsWith("```")) {
            const lang = line.trim().slice(3).trim();
            const code = [];
            i++;
            while (i < lines.length && !lines[i].trim().startsWith("```")) code.push(lines[i++]);
            i++;
            blocks.push(
                <div key={blocks.length} className="my-2 rounded-xl overflow-hidden bg-slate-900 text-slate-100">
                    {lang && <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-slate-400 bg-slate-800">{lang}</div>}
                    <pre className="px-3 py-2.5 overflow-x-auto text-[12.5px] leading-relaxed"><code>{code.join("\n")}</code></pre>
                </div>
            );
            continue;
        }

        // Lists
        if (/^\s*([-*•]|\d+[.)])\s+/.test(line)) {
            const ordered = /^\s*\d+[.)]\s+/.test(line);
            const items = [];
            while (i < lines.length && /^\s*([-*•]|\d+[.)])\s+/.test(lines[i])) {
                items.push(lines[i].replace(/^\s*([-*•]|\d+[.)])\s+/, ""));
                i++;
            }
            const List = ordered ? "ol" : "ul";
            blocks.push(
                <List key={blocks.length} className={`my-1.5 pl-5 space-y-0.5 ${ordered ? "list-decimal" : "list-disc"}`}>
                    {items.map((item, n) => <li key={n}>{inline(item, `${blocks.length}-${n}`)}</li>)}
                </List>
            );
            continue;
        }

        // Headings → bold line
        const heading = line.match(/^#{1,4}\s+(.*)/);
        if (heading) {
            blocks.push(<p key={blocks.length} className="mt-2 mb-1 font-bold">{inline(heading[1], blocks.length)}</p>);
            i++;
            continue;
        }

        // Paragraph (consecutive plain lines)
        if (line.trim()) {
            const para = [];
            while (i < lines.length && lines[i].trim() && !/^\s*([-*•]|\d+[.)])\s+|^```|^#{1,4}\s/.test(lines[i])) para.push(lines[i++]);
            blocks.push(<p key={blocks.length} className="my-1.5">{inline(para.join(" "), blocks.length)}</p>);
            continue;
        }
        i++;
    }
    return <div className={`${className} leading-relaxed break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0`}>{blocks}</div>;
};

export default ChatMarkdown;
