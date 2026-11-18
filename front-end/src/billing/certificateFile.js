import Template from "../../public/brand/certificate-template.jpg";

// The certificate as a clean PDF file, made in the browser: the same template, text, fonts and positions as
// CertificateSheet (Certificate.jsx), drawn on a canvas, then put on one PDF page of exactly its size. Unlike
// printing, nothing else ends up on the page (browsers add a date, title and web address to printed pages).

const SERIF = "'Cormorant Garamond', Georgia, serif";
const TITLE = "'Cinzel', 'Times New Roman', serif";
const SCRIPT = "'Great Vibes', 'Brush Script MT', cursive";
const MONO = "ui-monospace, Consolas, monospace";
const W = 3072, H = 2048;            // twice the template (1536 × 1024): sharp when printed
const CQW = W / 100;                 // 1cqw on the page = 1% of the certificate's width

const loadImage = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
});

// The same rule as Certificate.jsx: long names get a smaller script size
const nameSize = (name) => Math.min(6.4, 120 / Math.max(name.length, 1));

/**
 * Draws one line of text centred on (x%, y%) of the certificate.
 * size in cqw; spacing in em; weight / style as in CSS.
 */
const write = (ctx, text, { x = 50, y, size, family, color, weight = 400, style = "normal", spacing = 0 }) => {
    const px = size * CQW;
    ctx.font = `${style} ${weight} ${px}px ${family}`;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${spacing * px}px`;
    // with letter spacing the last letter carries extra space on its right: move half of it back
    ctx.fillText(text, (x / 100) * W + (spacing * px) / 2, (y / 100) * H);
};

export const drawCertificate = async (cert) => {
    const host = window.location.host;
    const fonts = [`700 40px ${TITLE}`, `600 40px ${SERIF}`, `italic 400 40px ${SERIF}`, `400 40px ${SCRIPT}`];
    await Promise.all(fonts.map((f) => document.fonts?.load(f).catch(() => null)));
    const template = await loadImage(Template);

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(template, 0, 0, W, H);

    write(ctx, "Certificate of Completion", { y: 33.5, size: 3.6, family: TITLE, color: "#0b3a7e", weight: 700, spacing: 0.12 });
    write(ctx, "THIS IS PROUDLY PRESENTED TO", { y: 41, size: 1.55, family: SERIF, color: "#4b5563", weight: 600, spacing: 0.32 });
    write(ctx, cert.name, { y: 50.5, size: nameSize(cert.name), family: SCRIPT, color: "#0f172a" });

    // gold rule under the name
    const ruleW = 0.38 * W, ruleX = (W - ruleW) / 2, ruleY = 0.572 * H, ruleH = 0.18 * CQW;
    const gold = ctx.createLinearGradient(ruleX, 0, ruleX + ruleW, 0);
    gold.addColorStop(0, "rgba(212,160,23,0)");
    gold.addColorStop(0.15, "#d4a017");
    gold.addColorStop(0.5, "#f5c542");
    gold.addColorStop(0.85, "#d4a017");
    gold.addColorStop(1, "rgba(212,160,23,0)");
    ctx.fillStyle = gold;
    ctx.fillRect(ruleX, ruleY - ruleH / 2, ruleW, ruleH);

    write(ctx, "for successfully completing every lesson of the course", { y: 62.5, size: 1.75, family: SERIF, color: "#374151", style: "italic" });
    write(ctx, cert.courseName, { y: 69, size: 3, family: TITLE, color: "#1d6fd8", weight: 700, spacing: 0.06 });
    write(ctx, "Practical, project-based training · Samaale Academy", { y: 75.3, size: 1.35, family: SERIF, color: "#4b8a2b", weight: 600, spacing: 0.04 });

    const issued = new Date(cert.issuedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    write(ctx, issued, { x: 33.3, y: 83.3, size: 1.65, family: SERIF, color: "#0f172a", weight: 600 });
    write(ctx, "DATE ISSUED", { x: 33.3, y: 89.6, size: 1.15, family: SERIF, color: "#4b5563", weight: 600, spacing: 0.22 });

    write(ctx, cert.code, { x: 66.7, y: 83.3, size: 1.45, family: MONO, color: "#0f172a", weight: 700, spacing: 0.08 });
    // two lines centred together on y 89.6 (as on the page)
    write(ctx, "CERTIFICATE ID", { x: 66.7, y: 88.75, size: 1.15, family: SERIF, color: "#4b5563", weight: 600, spacing: 0.22 });
    write(ctx, `Verify at ${host}/verify`, { x: 66.7, y: 91.35, size: 1, family: SERIF, color: "#6b7280" });
    return canvas;
};

// ---------- a one-page PDF around a JPEG ----------

const ascii = (s) => new TextEncoder().encode(s);

// The page is A4 wide (842 pt) with the certificate's own proportions, so the image fills it edge to edge
const pdfFromJpeg = (jpeg, width, height) => {
    const pageW = 842, pageH = Math.round((842 * height) / width * 100) / 100;
    const content = ascii(`q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q`);
    const objects = [
        [ascii("<< /Type /Catalog /Pages 2 0 R >>")],
        [ascii("<< /Type /Pages /Kids [3 0 R] /Count 1 >>")],
        [ascii(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`)],
        [ascii(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`), jpeg, ascii("\nendstream")],
        [ascii(`<< /Length ${content.length} >>\nstream\n`), content, ascii("\nendstream")]
    ];
    const parts = [ascii("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n")];
    let length = parts[0].length;
    const offsets = [];
    objects.forEach((body, i) => {
        offsets.push(length);
        const pieces = [ascii(`${i + 1} 0 obj\n`), ...body, ascii("\nendobj\n")];
        parts.push(...pieces);
        length += pieces.reduce((n, p) => n + p.length, 0);
    });
    const xref = [`xref\n0 ${objects.length + 1}\n`, "0000000000 65535 f \n", ...offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`)].join("");
    parts.push(ascii(xref), ascii(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${length}\n%%EOF\n`));
    return new Blob(parts, { type: "application/pdf" });
};

const save = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: filename });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
};

const fileName = (cert, ext) => `Samaale-certificate-${String(cert.courseName || "course").replace(/[^\w-]+/g, "-")}-${cert.code}.${ext}`;

export const downloadCertificatePdf = async (cert) => {
    const canvas = await drawCertificate(cert);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    const jpeg = new Uint8Array(await blob.arrayBuffer());
    save(pdfFromJpeg(jpeg, canvas.width, canvas.height), fileName(cert, "pdf"));
};

export const downloadCertificateImage = async (cert) => {
    const canvas = await drawCertificate(cert);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    save(blob, fileName(cert, "png"));
};
