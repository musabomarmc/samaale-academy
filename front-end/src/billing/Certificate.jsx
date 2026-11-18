import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Download, Image as ImageIcon, Loader2, Printer, Lock } from "lucide-react";
import { useSubscription } from "../context/subscription.context.jsx";
import { courses } from "../offline/courses.js";
import Template from "../../public/brand/certificate-template.jpg";
import { useT } from "../i18n/online.js";
import { downloadCertificateImage, downloadCertificatePdf } from "./certificateFile.js";

const SERIF = "'Cormorant Garamond', Georgia, serif";
const TITLE = "'Cinzel', 'Times New Roman', serif";
const SCRIPT = "'Great Vibes', 'Brush Script MT', cursive";

// Places text on the template. x/y are % of the template (1536×1024); sizes are % of its width (cqw),
// so the layout is identical on a phone, a laptop and on paper.
const At = ({ x = 50, y, w = 64, children, style }) => (
    <div className="absolute text-center" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, transform: "translate(-50%, -50%)", ...style }}>
        {children}
    </div>
);

// Long names get a smaller script size so they stay on one line
const nameSize = (name) => `${Math.min(6.4, 120 / Math.max(name.length, 1))}cqw`;

// The certificate itself (also used by the public verification page). It stays in English: a formal document checked by employers anywhere.
export const CertificateSheet = ({ cert }) => {
    return (
        <div
            className="certificate-sheet relative w-full max-w-5xl mx-auto aspect-[3/2] overflow-hidden rounded-sm shadow-2xl print:shadow-none print:max-w-none bg-white"
            style={{ containerType: "inline-size" }}
        >
            <img src={Template} alt="" className="absolute inset-0 h-full w-full object-cover select-none" draggable={false} />

            <At y={33.5}>
                <p style={{ fontFamily: TITLE, fontSize: "3.6cqw", letterSpacing: "0.12em", color: "#0b3a7e", fontWeight: 700, lineHeight: 1 }}>Certificate of Completion</p>
            </At>

            <At y={41}>
                <p style={{ fontFamily: SERIF, fontSize: "1.55cqw", letterSpacing: "0.32em", color: "#4b5563", textTransform: "uppercase", fontWeight: 600 }}>This is proudly presented to</p>
            </At>

            <At y={50.5} w={70}>
                <p style={{ fontFamily: SCRIPT, fontSize: nameSize(cert.name), color: "#0f172a", lineHeight: 1.1, whiteSpace: "nowrap", wordSpacing: "0.18em" }}>{cert.name}</p>
            </At>

            {/* Gold rule under the name */}
            <At y={57.2} w={38}>
                <div style={{ height: "0.18cqw", background: "linear-gradient(90deg, transparent, #d4a017 15%, #f5c542 50%, #d4a017 85%, transparent)" }} />
            </At>

            <At y={62.5}>
                <p style={{ fontFamily: SERIF, fontSize: "1.75cqw", color: "#374151", fontStyle: "italic" }}>for successfully completing every lesson of the course</p>
            </At>

            <At y={69}>
                <p style={{ fontFamily: TITLE, fontSize: "3cqw", color: "#1d6fd8", fontWeight: 700, letterSpacing: "0.06em", lineHeight: 1 }}>{cert.courseName}</p>
            </At>

            <At y={75.3} w={56}>
                <p style={{ fontFamily: SERIF, fontSize: "1.35cqw", color: "#4b8a2b", fontWeight: 600, letterSpacing: "0.04em" }}>Practical, project-based training · Samaale Academy</p>
            </At>

            {/* Date — on the line left of the seal */}
            <At x={33.3} y={83.3} w={20}>
                <p style={{ fontFamily: SERIF, fontSize: "1.65cqw", color: "#0f172a", fontWeight: 600 }}>{new Date(cert.issuedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>
            </At>
            <At x={33.3} y={89.6} w={20}>
                <p style={{ fontFamily: SERIF, fontSize: "1.15cqw", letterSpacing: "0.22em", color: "#4b5563", textTransform: "uppercase", fontWeight: 600 }}>Date issued</p>
            </At>

            {/* Certificate ID — on the line right of the seal */}
            <At x={66.7} y={83.3} w={20}>
                <p style={{ fontFamily: "ui-monospace, Consolas, monospace", fontSize: "1.45cqw", color: "#0f172a", fontWeight: 700, letterSpacing: "0.08em" }}>{cert.code}</p>
            </At>
            <At x={66.7} y={89.6} w={26}>
                <p style={{ fontFamily: SERIF, fontSize: "1.15cqw", letterSpacing: "0.22em", color: "#4b5563", textTransform: "uppercase", fontWeight: 600 }}>Certificate ID</p>
                <p style={{ fontFamily: SERIF, fontSize: "1cqw", color: "#6b7280", marginTop: "0.2cqw" }}>Verify at {window.location.host}/verify</p>
            </At>
        </div>
    );
};

const Certificate = () => {
    const t = useT();
    const { course } = useParams();
    const { issueCertificate } = useSubscription();
    const [result, setResult] = useState(null);
    const [making, setMaking] = useState("");
    const [failed, setFailed] = useState(false);
    // The certificate as a file of its own: nothing else on the page (printing adds the browser's date and web address)
    const download = async (kind) => {
        setMaking(kind);
        setFailed(false);
        try {
            await (kind === "pdf" ? downloadCertificatePdf : downloadCertificateImage)(result.data);
        } catch {
            setFailed(true);
        }
        setMaking("");
    };
    const meta = courses.find((c) => c.id === course);
    // Online courses ("online-<id>") go back to the classroom
    const onlineId = course.startsWith("online-") ? course.slice(7) : null;
    const back = onlineId ? { to: `/online/classroom/${onlineId}`, label: t("My classroom") } : { to: "/my-plan", label: t("My plan") };

    useEffect(() => {
        issueCertificate(course).then(setResult);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [course]);

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-gray-950 print:bg-white print:min-h-0 py-8 px-4 print:p-0">
            {/* Print the certificate alone, filling a landscape page */}
            <style>{"@page { size: A4 landscape; margin: 0; } @media print { html, body { background: #fff !important; } .certificate-sheet { width: 100vw !important; max-width: none !important; border-radius: 0 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }"}</style>
            <div className="max-w-5xl mx-auto mb-6 flex items-center justify-between gap-3 print:hidden">
                <Link to={back.to} className="inline-flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">
                    <ArrowLeft size={16} /> {t(back.label)}
                </Link>
                {result?.success && (
                    <div className="flex flex-wrap justify-end gap-2">
                        <button type="button" disabled={Boolean(making)} onClick={() => download("pdf")} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold">
                            {making === "pdf" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} {t("Download PDF")}</button>
                        <button type="button" disabled={Boolean(making)} onClick={() => download("image")} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 text-sm font-semibold">
                            {making === "image" ? <Loader2 size={16} className="animate-spin" /> : <ImageIcon size={16} />} {t("Image")}</button>
                        <button type="button" onClick={() => window.print()} title={t("If the printout shows a date or web address, untick \"Headers and footers\" under More settings")} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 text-sm font-semibold">
                            <Printer size={16} /> {t("Print")}</button>
                    </div>
                )}
            </div>

            {failed && <p role="alert" className="max-w-5xl mx-auto mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300 print:hidden">{t("The file could not be made. Please try again, or use Print.")}</p>}
            {!result ? (
                <div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
            ) : result.success ? (
                <CertificateSheet cert={result.data} />
            ) : (
                <div className="max-w-lg mx-auto text-center rounded-2xl p-10 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                    <Lock className="h-10 w-10 mx-auto text-gray-400" />
                    <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{t("Certificate not available yet")}</h1>
                    <p className="mt-2 text-gray-600 dark:text-gray-400">{result.message}</p>
                    <div className="mt-6 flex justify-center gap-3">
                        {result.code === "PLAN_REQUIRED"
                            ? <Link to="/pricing" className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm">{t("See plans")}</Link>
                            : onlineId ? <Link to={back.to} className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm">{t("Back to the classroom")}</Link>
                            : meta && <Link to={meta.courseLink} className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm">{t("Continue {{name}}", { name: meta.courseName })}</Link>}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Certificate;
