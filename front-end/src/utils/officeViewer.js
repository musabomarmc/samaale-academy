// Reads Word (.docx), Excel (.xlsx) and PowerPoint (.pptx) files in the browser, so learners can read lesson
// documents without downloading them and without sending private files to an outside viewer.
// Those files are ZIP archives of XML: the archive is unpacked here (the browser's own DecompressionStream) and the
// text is turned into page elements. Elements are always created with createElement / textContent, never innerHTML,
// so nothing in a document can run as code. Older .doc / .xls / .ppt files are not supported (they download).

export const OFFICE_KINDS = { docx: "Word", xlsx: "Excel", pptx: "PowerPoint" };
export const officeKindOf = (filename = "") => {
    const ext = String(filename).split(".").pop().toLowerCase();
    return OFFICE_KINDS[ext] ? ext : null;
};
export const officeSupported = () => typeof DecompressionStream !== "undefined";

// ---------- ZIP ----------

export const readZip = (buffer) => {
    const view = new DataView(buffer);
    // the end-of-central-directory record is within the last 64 KB
    let end = -1;
    for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i--) {
        if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
    }
    if (end < 0) throw new Error("not a zip file");
    const count = view.getUint16(end + 10, true);
    let at = view.getUint32(end + 16, true);
    const entries = new Map();
    const decoder = new TextDecoder();
    for (let i = 0; i < count; i++) {
        if (view.getUint32(at, true) !== 0x02014b50) break;
        const method = view.getUint16(at + 10, true);
        const compressed = view.getUint32(at + 20, true);
        const nameLength = view.getUint16(at + 28, true);
        const extraLength = view.getUint16(at + 30, true);
        const commentLength = view.getUint16(at + 32, true);
        const local = view.getUint32(at + 42, true);
        const name = decoder.decode(new Uint8Array(buffer, at + 46, nameLength));
        entries.set(name, { method, compressed, local });
        at += 46 + nameLength + extraLength + commentLength;
    }
    const bytes = async (name) => {
        const entry = entries.get(name);
        if (!entry) return null;
        const start = entry.local + 30 + view.getUint16(entry.local + 26, true) + view.getUint16(entry.local + 28, true);
        const data = new Uint8Array(buffer, start, entry.compressed);
        if (entry.method === 0) return data;
        if (entry.method !== 8) throw new Error("unsupported compression");
        const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        return new Uint8Array(await new Response(stream).arrayBuffer());
    };
    const text = async (name) => {
        const data = await bytes(name);
        return data ? new TextDecoder().decode(data) : null;
    };
    const xml = async (name) => {
        const source = await text(name);
        return source ? new DOMParser().parseFromString(source, "application/xml") : null;
    };
    return { names: [...entries.keys()], bytes, xml };
};

// ---------- small helpers ----------

const el = (tag, className, children = []) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    for (const child of [].concat(children)) if (child != null) node.append(child);
    return node;
};
// Children with a given local name (namespaces vary between files)
const kids = (node, name) => [...(node?.children || [])].filter((c) => c.localName === name);
const kid = (node, name) => kids(node, name)[0] || null;
const attr = (node, name) => {
    if (!node) return null;
    for (const a of node.attributes) if (a.localName === name) return a.value;
    return null;
};
const descendants = (node, name) => [...(node?.getElementsByTagNameNS("*", name) || [])];
const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", bmp: "image/bmp" };
const safeLink = (url) => (/^https?:\/\//i.test(url || "") ? url : null);

// Relationships of a part (images, links): { id: target }
const relations = async (zip, part) => {
    const folder = part.slice(0, part.lastIndexOf("/") + 1);
    const doc = await zip.xml(`${folder}_rels/${part.slice(folder.length)}.rels`);
    const map = {};
    for (const r of descendants(doc, "Relationship")) {
        const target = attr(r, "Target") || "";
        map[attr(r, "Id")] = attr(r, "TargetMode") === "External" ? target : (target.startsWith("/") ? target.slice(1) : folder + target).replace(/[^/]+\/\.\.\//g, "");
    }
    return map;
};

// ---------- Word ----------
// The document's own look is kept: text colours, highlights, shading, fonts and sizes, centred text, indents, the
// borders and colours of paragraphs and table cells, and numbered / bulleted lists. Styles (styles.xml) are read too,
// so a heading keeps the colour and size its style gives it. Every value is checked before it reaches the page.

const HEX = /^[0-9a-f]{6}$/i;
const colorOf = (value) => (HEX.test(value || "") ? `#${value}` : null);
const HIGHLIGHT = {
    yellow: "#ffff00", green: "#00ff00", cyan: "#00ffff", magenta: "#ff00ff", blue: "#0000ff", red: "#ff0000",
    darkBlue: "#00008b", darkCyan: "#008b8b", darkGreen: "#006400", darkMagenta: "#800080", darkRed: "#8b0000",
    darkYellow: "#808000", darkGray: "#a9a9a9", lightGray: "#d3d3d3", black: "#000000", white: "#ffffff"
};
const numberOf = (value) => (value == null || value === "" || !Number.isFinite(Number(value)) ? null : Number(value));
const twipsToPt = (value) => { const n = numberOf(value); return n === null ? undefined : Math.max(-200, Math.min(400, n / 20)); };
const isOn = (node) => (node ? !["0", "false", "off"].includes(attr(node, "val")) : undefined);
const FONT_NAME = /^[\w .-]{1,40}$/;
const MONO = /courier|consolas|mono|menlo|lucida console/i;
// only the properties that are set (so styles can be layered: defaults → style → the text's own)
const defined = (props) => Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined && v !== null));

const readRun = (rPr) => {
    if (!rPr) return {};
    const color = kid(rPr, "color"), shd = kid(rPr, "shd"), fonts = kid(rPr, "rFonts"), vert = attr(kid(rPr, "vertAlign"), "val");
    const underline = kid(rPr, "u");
    const size = numberOf(attr(kid(rPr, "sz"), "val"));
    return defined({
        bold: isOn(kid(rPr, "b")),
        italic: isOn(kid(rPr, "i")),
        underline: underline ? attr(underline, "val") !== "none" : undefined,
        strike: isOn(kid(rPr, "strike")) || isOn(kid(rPr, "dstrike")),
        color: color && colorOf(attr(color, "val")),
        highlight: HIGHLIGHT[attr(kid(rPr, "highlight"), "val")],
        fill: shd && colorOf(attr(shd, "fill")),
        size: size ? Math.max(4, Math.min(96, size / 2)) : undefined,
        font: fonts && FONT_NAME.test(attr(fonts, "ascii") || "") ? attr(fonts, "ascii") : undefined,
        vert: ["superscript", "subscript"].includes(vert) ? vert : undefined
    });
};

const readBorder = (node) => {
    const style = attr(node, "val");
    if (!node || !style || ["nil", "none"].includes(style)) return node ? "none" : undefined;
    const width = Math.max(0.5, Math.min(6, (numberOf(attr(node, "sz")) || 4) / 8));
    return `${width}pt ${style === "double" ? "double" : style.startsWith("dash") || style === "dotted" ? "dashed" : "solid"} ${colorOf(attr(node, "color")) || "#000000"}`;
};
const SIDES = { top: "top", bottom: "bottom", left: "left", start: "left", right: "right", end: "right" };
const readBorders = (node) => {
    const out = {};
    for (const c of node?.children || []) if (SIDES[c.localName]) out[SIDES[c.localName]] = readBorder(c);
    return defined(out);
};

const readPara = (pPr) => {
    if (!pPr) return {};
    const spacing = kid(pPr, "spacing"), ind = kid(pPr, "ind"), shd = kid(pPr, "shd"), borders = kid(pPr, "pBdr");
    const line = numberOf(attr(spacing, "line"));
    const rule = attr(spacing, "lineRule");
    const align = { center: "center", right: "right", end: "right", both: "justify", distribute: "justify", left: "left", start: "left" }[attr(kid(pPr, "jc"), "val")];
    return defined({
        align,
        fill: shd && colorOf(attr(shd, "fill")),
        borders: borders ? readBorders(borders) : undefined,
        before: twipsToPt(attr(spacing, "before")),
        after: twipsToPt(attr(spacing, "after")),
        line: line && (!rule || rule === "auto") ? Math.max(1, Math.min(3, (line / 240) * 1.15)) : undefined,
        left: twipsToPt(attr(ind, "left") ?? attr(ind, "start")),
        right: twipsToPt(attr(ind, "right") ?? attr(ind, "end")),
        firstLine: twipsToPt(attr(ind, "firstLine")) ?? (attr(ind, "hanging") ? -twipsToPt(attr(ind, "hanging")) : undefined)
    });
};

// styles.xml → { para(id), run(id), defaults }: each style with what it is based on already layered in
const readStyles = async (zip) => {
    const doc = await zip.xml("word/styles.xml");
    const raw = new Map();
    for (const s of descendants(doc, "style")) {
        raw.set(attr(s, "styleId"), { basedOn: attr(kid(s, "basedOn"), "val"), p: readPara(kid(s, "pPr")), r: readRun(kid(s, "rPr")) });
    }
    const resolved = new Map();
    const resolve = (id, depth = 0) => {
        if (!id || !raw.has(id) || depth > 20) return { p: {}, r: {} };
        if (resolved.has(id)) return resolved.get(id);
        const own = raw.get(id), base = resolve(own.basedOn, depth + 1);
        const result = { p: { ...base.p, ...own.p, borders: { ...base.p.borders, ...own.p.borders } }, r: { ...base.r, ...own.r } };
        resolved.set(id, result);
        return result;
    };
    const defaults = descendants(doc, "docDefaults")[0];
    const normal = [...raw.keys()].find((id) => id && id.toLowerCase() === "normal");
    return {
        defaults: { p: readPara(descendants(defaults, "pPr")[0]), r: readRun(descendants(defaults, "rPr")[0]) },
        style: (id) => resolve(id || normal)
    };
};

// numbering.xml → (numId, level) → "bullet" | "decimal" | …
const readNumbering = async (zip) => {
    const doc = await zip.xml("word/numbering.xml");
    const abstract = new Map();
    for (const a of descendants(doc, "abstractNum")) {
        abstract.set(attr(a, "abstractNumId"), new Map(kids(a, "lvl").map((l) => [attr(l, "ilvl"), attr(kid(l, "numFmt"), "val") || "bullet"])));
    }
    const nums = new Map(descendants(doc, "num").map((n) => [attr(n, "numId"), attr(kid(n, "abstractNumId"), "val")]));
    return (numId, level) => abstract.get(nums.get(numId))?.get(level || "0") || "bullet";
};
const LIST_STYLE = { decimal: "decimal", lowerLetter: "lower-alpha", upperLetter: "upper-alpha", lowerRoman: "lower-roman", upperRoman: "upper-roman" };

const applyRunStyle = (node, r) => {
    if (r.color) node.style.color = r.color;
    if (r.highlight || r.fill) node.style.backgroundColor = r.highlight || r.fill;
    if (r.size) node.style.fontSize = `${r.size}pt`;
    if (r.font) node.style.fontFamily = `"${r.font}", ${MONO.test(r.font) ? "ui-monospace, monospace" : "ui-sans-serif, system-ui, sans-serif"}`;
    if (r.bold !== undefined) node.style.fontWeight = r.bold ? "700" : "400";
    if (r.italic !== undefined) node.style.fontStyle = r.italic ? "italic" : "normal";
    const lines = [r.underline && "underline", r.strike && "line-through"].filter(Boolean);
    if (lines.length) node.style.textDecoration = lines.join(" ");
    if (r.vert) { node.style.verticalAlign = r.vert === "superscript" ? "super" : "sub"; node.style.fontSize = "0.75em"; }
};

const applyParaStyle = (node, p) => {
    if (p.align) node.style.textAlign = p.align;
    if (p.before !== undefined) node.style.marginTop = `${p.before}pt`;
    if (p.after !== undefined) node.style.marginBottom = `${p.after}pt`;
    if (p.line) node.style.lineHeight = String(p.line);
    if (p.left) node.style.marginLeft = `${p.left}pt`;
    if (p.right) node.style.marginRight = `${p.right}pt`;
    if (p.firstLine) node.style.textIndent = `${p.firstLine}pt`;
    if (p.fill) node.style.backgroundColor = p.fill;
    for (const [side, value] of Object.entries(p.borders || {})) if (value !== "none") node.style[`border${side[0].toUpperCase()}${side.slice(1)}`] = value;
    if (p.fill || Object.values(p.borders || {}).some((b) => b !== "none")) node.style.padding = "1pt 6pt";
};

const runNode = (r, ctx, base) => {
    const rPr = kid(r, "rPr");
    const props = { ...base, ...ctx.styles.style(attr(kid(rPr, "rStyle"), "val")).r, ...readRun(rPr) };
    const span = el("span");
    for (const c of r.children) {
        if (c.localName === "t") span.append(c.textContent);
        else if (c.localName === "tab") span.append("\t");
        else if (c.localName === "br" || c.localName === "cr") span.append(el("br"));
    }
    applyRunStyle(span, props);
    return span;
};

const paragraphContent = async (p, ctx, base) => {
    const parts = [];
    for (const c of p.children) {
        if (c.localName === "r") {
            parts.push(runNode(c, ctx, base));
            // pictures inside the run
            for (const blip of descendants(c, "blip")) {
                const target = ctx.links[attr(blip, "embed")];
                const data = target && await ctx.zip.bytes(target);
                if (data) {
                    const url = URL.createObjectURL(new Blob([data], { type: MIME[target.split(".").pop().toLowerCase()] || "image/png" }));
                    ctx.urls.push(url);
                    const img = el("img", "my-3 inline-block max-w-full rounded-lg");
                    img.src = url;
                    img.alt = "";
                    parts.push(img);
                }
            }
        } else if (c.localName === "hyperlink") {
            const href = safeLink(ctx.links[attr(c, "id")]);
            const inner = await paragraphContent(c, ctx, base);
            if (href) {
                const a = el("a", "text-blue-600 underline", inner);
                a.href = href;
                a.target = "_blank";
                a.rel = "noreferrer noopener";
                parts.push(a);
            } else parts.push(...inner);
        } else if (["ins", "smartTag", "sdt", "sdtContent", "fldSimple"].includes(c.localName)) {
            parts.push(...await paragraphContent(c, ctx, base));
        }
    }
    return parts;
};

const HEADING = { title: "h1", heading1: "h1", heading2: "h2", heading3: "h3", heading4: "h4", heading5: "h4", heading6: "h4", subtitle: "h3" };
const HEADING_CLASS = { h1: "text-2xl font-extrabold", h2: "text-xl font-bold", h3: "text-lg font-bold", h4: "font-bold" };

const tableNode = async (tbl, ctx) => {
    const tblPr = kid(tbl, "tblPr");
    const outer = readBorders(kid(tblPr, "tblBorders"));
    const inside = { h: readBorder(kid(kid(tblPr, "tblBorders"), "insideH")), v: readBorder(kid(kid(tblPr, "tblBorders"), "insideV")) };
    const fallback = (value) => (value && value !== "none" ? value.replace(/ #000000$/, " #d1d5db") : value);
    const table = el("table", "my-3 w-full border-collapse text-sm");
    const rows = kids(tbl, "tr");
    for (const [ri, tr] of rows.entries()) {
        const row = el("tr");
        const cells = kids(tr, "tc");
        for (const [ci, tc] of cells.entries()) {
            const tcPr = kid(tc, "tcPr");
            const cell = el("td", "px-2 py-1.5 align-top");
            const span = numberOf(attr(kid(tcPr, "gridSpan"), "val"));
            if (span > 1) cell.colSpan = Math.min(span, 50);
            const shd = kid(tcPr, "shd");
            const fill = shd && colorOf(attr(shd, "fill"));
            if (fill) cell.style.backgroundColor = fill;
            const valign = attr(kid(tcPr, "vAlign"), "val");
            if (["center", "bottom"].includes(valign)) cell.style.verticalAlign = valign === "center" ? "middle" : "bottom";
            // the cell's own borders win over the table's (outside edges, then the lines between cells)
            const own = readBorders(kid(tcPr, "tcBorders"));
            const edge = {
                top: own.top ?? (ri === 0 ? outer.top : inside.h),
                bottom: own.bottom ?? (ri === rows.length - 1 ? outer.bottom : inside.h),
                left: own.left ?? (ci === 0 ? outer.left : inside.v),
                right: own.right ?? (ci === cells.length - 1 ? outer.right : inside.v)
            };
            for (const [side, value] of Object.entries(edge)) {
                const v = fallback(value) ?? "1px solid #d1d5db";
                cell.style[`border${side[0].toUpperCase()}${side.slice(1)}`] = v === "none" ? "0" : v;
            }
            for (const part of await docxBody(tc, ctx)) cell.append(part);
            row.append(cell);
        }
        table.append(row);
    }
    return el("div", "overflow-x-auto", table);
};

const docxBody = async (body, ctx) => {
    const out = [];
    let list = null;
    for (const node of body.children) {
        if (node.localName === "p") {
            const pPr = kid(node, "pPr");
            const styleId = attr(kid(pPr, "pStyle"), "val");
            const style = ctx.styles.style(styleId);
            const para = { ...ctx.styles.defaults.p, ...style.p, ...readPara(pPr), borders: { ...style.p.borders, ...readPara(pPr).borders } };
            const base = { ...ctx.styles.defaults.r, ...style.r };
            const content = await paragraphContent(node, ctx, base);
            const numPr = kid(pPr, "numPr");
            const numId = attr(kid(numPr, "numId"), "val");
            if (numPr && numId !== "0") {
                const level = attr(kid(numPr, "ilvl"), "val") || "0";
                const format = ctx.numbering(numId, level);
                const ordered = format !== "bullet";
                if (!list || list.numId !== numId || list.level !== level) {
                    const listNode = el(ordered ? "ol" : "ul", `my-1 space-y-1 pl-6 ${ordered ? "list-decimal" : "list-disc"}`);
                    if (ordered && LIST_STYLE[format]) listNode.style.listStyleType = LIST_STYLE[format];
                    listNode.style.marginLeft = `${Number(level) * 18}pt`;
                    list = { node: listNode, numId, level };
                    out.push(listNode);
                }
                const li = el("li", "", content);
                if (para.align) li.style.textAlign = para.align;
                list.node.append(li);
                continue;
            }
            list = null;
            const key = (styleId || "").toLowerCase().replace(/\s+/g, "");
            const tag = HEADING[key] || (key.startsWith("heading") ? "h4" : "p");
            const block = el(tag, tag === "p" ? "whitespace-pre-wrap" : HEADING_CLASS[tag], content.length ? content : [el("br")]);
            applyParaStyle(block, para);
            out.push(block);
        } else if (node.localName === "tbl") {
            list = null;
            out.push(await tableNode(node, ctx));
        } else if (["sdt", "sdtContent"].includes(node.localName)) {
            out.push(...await docxBody(node, ctx));
        }
    }
    return out;
};

const renderDocx = async (zip, ctx) => {
    const doc = await zip.xml("word/document.xml");
    const body = descendants(doc, "body")[0];
    if (!body) throw new Error("no document");
    const [links, styles, numbering] = await Promise.all([relations(zip, "word/document.xml"), readStyles(zip), readNumbering(zip)]);
    // the page's dark mode never changes the document: it keeps the colours it was written with
    const article = el("article", "mx-auto max-w-3xl leading-relaxed text-gray-900", await docxBody(body, { ...ctx, zip, links, styles, numbering }));
    article.style.colorScheme = "light";
    return article;
};

// ---------- Excel ----------

const columnIndex = (ref) => {
    let n = 0;
    for (const ch of (ref.match(/^[A-Z]+/) || [""])[0]) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n - 1;
};

const renderXlsx = async (zip) => {
    const shared = (await zip.xml("xl/sharedStrings.xml"));
    const strings = descendants(shared, "si").map((si) => descendants(si, "t").map((t) => t.textContent).join(""));
    const book = await zip.xml("xl/workbook.xml");
    const rels = await relations(zip, "xl/workbook.xml");
    const sheets = descendants(book, "sheet").map((s) => ({ name: attr(s, "name"), part: rels[attr(s, "id")] })).filter((s) => s.part);
    const out = el("div", "space-y-6");
    for (const sheet of sheets) {
        const doc = await zip.xml(sheet.part);
        const rows = descendants(doc, "row");
        const table = el("table", "w-full border-collapse text-sm");
        for (const row of rows.slice(0, 2000)) {
            const cells = [];
            for (const c of kids(row, "c")) {
                const type = attr(c, "t");
                const v = kid(c, "v")?.textContent ?? "";
                const value = type === "s" ? strings[Number(v)] ?? "" : type === "inlineStr" ? descendants(c, "t").map((t) => t.textContent).join("") : type === "b" ? (v === "1" ? "TRUE" : "FALSE") : v;
                cells[columnIndex(attr(c, "r") || "A")] = value;
            }
            const tr = el("tr");
            for (let i = 0; i < cells.length; i++) tr.append(el("td", "border border-gray-300 px-2 py-1 align-top whitespace-pre-wrap", cells[i] ?? ""));
            table.append(tr);
        }
        out.append(el("section", "", [el("h3", "mb-2 font-bold text-gray-900", sheet.name || "Sheet"), el("div", "overflow-x-auto", table)]));
    }
    return out;
};

// ---------- PowerPoint ----------

const renderPptx = async (zip) => {
    const slides = zip.names.filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
        .sort((a, b) => Number(a.match(/\d+/g).pop()) - Number(b.match(/\d+/g).pop()));
    const out = el("div", "mx-auto max-w-3xl space-y-4");
    for (const [i, part] of slides.entries()) {
        const doc = await zip.xml(part);
        const card = el("section", "rounded-2xl border border-gray-200 bg-white p-5 shadow-sm", [el("p", "mb-2 text-xs font-bold uppercase tracking-wider text-gray-400", `${i + 1}`)]);
        for (const p of descendants(doc, "p")) {
            const text = descendants(p, "t").map((t) => t.textContent).join("");
            if (text.trim()) card.append(el("p", "my-1 text-gray-800", text));
        }
        out.append(card);
    }
    return out;
};

/**
 * Turns an Office file (ArrayBuffer) into page elements. Returns { node, cleanup } — call cleanup when the viewer
 * closes (it frees the pictures). Throws when the file cannot be read.
 */
export const renderOffice = async (buffer, kind) => {
    const zip = readZip(buffer);
    const ctx = { urls: [] };
    const node = kind === "docx" ? await renderDocx(zip, ctx) : kind === "xlsx" ? await renderXlsx(zip) : await renderPptx(zip);
    return { node, cleanup: () => ctx.urls.forEach((url) => URL.revokeObjectURL(url)) };
};
