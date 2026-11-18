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

const runNode = (r) => {
    const props = kid(r, "rPr");
    const on = (name) => { const p = kid(props, name); return p && !["0", "false"].includes(attr(p, "val")); };
    const frag = document.createDocumentFragment();
    for (const c of r.children) {
        if (c.localName === "t") frag.append(c.textContent);
        else if (c.localName === "tab") frag.append("\t");
        else if (c.localName === "br" || c.localName === "cr") frag.append(el("br"));
    }
    let node = frag;
    if (on("b")) node = el("strong", "", node);
    if (on("i")) node = el("em", "", node);
    if (on("u")) node = el("u", "", node);
    return node;
};

const paragraphContent = async (p, ctx) => {
    const parts = [];
    for (const c of p.children) {
        if (c.localName === "r") {
            parts.push(runNode(c));
            // pictures inside the run
            for (const blip of descendants(c, "blip")) {
                const target = ctx.links[attr(blip, "embed")];
                const data = target && await ctx.zip.bytes(target);
                if (data) {
                    const url = URL.createObjectURL(new Blob([data], { type: MIME[target.split(".").pop().toLowerCase()] || "image/png" }));
                    ctx.urls.push(url);
                    parts.push(el("img", "my-3 max-w-full rounded-lg", []));
                    parts[parts.length - 1].src = url;
                    parts[parts.length - 1].alt = "";
                }
            }
        } else if (c.localName === "hyperlink") {
            const href = safeLink(ctx.links[attr(c, "id")]);
            const inner = await paragraphContent(c, ctx);
            if (href) {
                const a = el("a", "text-blue-600 underline dark:text-sky-400", inner);
                a.href = href;
                a.target = "_blank";
                a.rel = "noreferrer noopener";
                parts.push(a);
            } else parts.push(...inner);
        } else if (["ins", "smartTag", "sdt", "sdtContent", "fldSimple"].includes(c.localName)) {
            parts.push(...await paragraphContent(c, ctx));
        }
    }
    return parts;
};

const HEADING = { title: "h1", heading1: "h1", heading2: "h2", heading3: "h3", heading4: "h4", heading5: "h4", heading6: "h4", subtitle: "h3" };
const HEADING_CLASS = {
    h1: "mb-3 mt-6 text-2xl font-extrabold text-gray-900 first:mt-0",
    h2: "mb-2 mt-5 text-xl font-bold text-gray-900",
    h3: "mb-2 mt-4 text-lg font-bold text-gray-900",
    h4: "mb-1 mt-3 font-bold text-gray-900"
};

const docxBody = async (body, ctx) => {
    const out = [];
    let list = null;
    for (const node of body.children) {
        if (node.localName === "p") {
            const props = kid(node, "pPr");
            const style = (attr(kid(props, "pStyle"), "val") || "").toLowerCase().replace(/\s+/g, "");
            const content = await paragraphContent(node, ctx);
            if (kid(props, "numPr")) {
                if (!list) { list = el("ul", "my-2 list-disc space-y-1 pl-6"); out.push(list); }
                list.append(el("li", "", content));
                continue;
            }
            list = null;
            const tag = HEADING[style] || (style.startsWith("heading") ? "h4" : null);
            if (tag) out.push(el(tag, HEADING_CLASS[tag], content));
            else out.push(el("p", "my-2 whitespace-pre-wrap leading-relaxed", content.length ? content : [el("br")]));
        } else if (node.localName === "tbl") {
            list = null;
            const table = el("table", "my-3 w-full border-collapse text-sm");
            for (const tr of kids(node, "tr")) {
                const row = el("tr");
                for (const tc of kids(tr, "tc")) {
                    const cell = el("td", "border border-gray-300 px-2 py-1.5 align-top");
                    for (const part of await docxBody(tc, ctx)) cell.append(part);
                    row.append(cell);
                }
                table.append(row);
            }
            out.push(el("div", "overflow-x-auto", table));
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
    const links = await relations(zip, "word/document.xml");
    return el("article", "mx-auto max-w-3xl", await docxBody(body, { ...ctx, zip, links }));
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
