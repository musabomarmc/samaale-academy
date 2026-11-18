import { useState } from "react";
import { Link2, Check } from "lucide-react";
import ChatMarkdown from "../assistant/ChatMarkdown.jsx";
import { sectionId } from "./legal.js";
import { useT } from "../../i18n/online.js";

// Copies a link to one section, so it can be shared ("…/terms-of-use#free-trial-and-plans-2")
const CopyLink = ({ id }) => {
    const t = useT();
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#${id}`);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            window.location.hash = id;
        }
    };
    return (
        <button type="button" onClick={copy} title={t("Copy a link to this section")} aria-label={t("Copy a link to this section")}
            className="print:hidden ml-auto flex-shrink-0 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-gray-400 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-gray-100 hover:text-gray-700 transition">
            {copied ? <><Check className="h-3.5 w-3.5 text-emerald-600" /> {t("Copied")}</> : <Link2 className="h-3.5 w-3.5" />}
        </button>
    );
};

/**
 * The numbered sections of a legal document.
 *   items      [{ section: { heading, body }, index }]  (index = position in the full document)
 *   translate  show the built-in text in the reader's language, line by line (off in the editor's preview);
 *              text an admin rewrote has no translation and shows as written
 */
const LegalSections = ({ items, translate = true }) => {
    const t = useT();
    const say = (text) => (translate ? text.split("\n").map((line) => (line.trim() ? t(line) : line)).join("\n") : text);
    return (
    <div className="space-y-6 sm:space-y-10">
        {items.map(({ section, index }) => {
            const id = sectionId(section.heading, index);
            return (
                <section key={id} id={id} className="group scroll-mt-28 break-inside-avoid-page">
                    <h2 className="flex items-start gap-3 text-xl font-bold text-gray-900">
                        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500 text-sm font-extrabold text-white shadow-sm print:bg-none print:text-gray-900">
                            {index + 1}
                        </span>
                        <span className="pt-0.5">{say(section.heading)}</span>
                        <CopyLink id={id} />
                    </h2>
                    <ChatMarkdown text={say(section.body)} className="mt-3 pl-11 text-[15px] text-gray-700 [&_p]:my-3 [&_ul]:my-3 [&_li]:my-1" />
                </section>
            );
        })}
    </div>
    );
};

export default LegalSections;
