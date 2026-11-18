import { useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { useT } from "../i18n/online.js";

// Shrinks a picture in the browser before it is sent (Somalia-friendly: a phone photo of 5MB becomes ~200KB)
const shrink = (file, maxWidth, maxHeight) => new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => resolve(blob ? new File([blob], "picture.webp", { type: "image/webp" }) : file), "image/webp", 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
});

const KINDS = {
    cover: { maxWidth: 1280, maxHeight: 800, aspect: "aspect-[16/9]", label: "Cover image", hint: "The main picture at the top of the course card. Landscape, at least 1200 × 675 pixels." },
    ad: { maxWidth: 1280, maxHeight: 720, aspect: "aspect-[16/9]", label: "Ad picture", hint: "Landscape, at least 1000 × 560 pixels. Without a picture the ad shows a coloured block." },
    hero: { maxWidth: 1920, maxHeight: 900, aspect: "aspect-[21/8]", label: "Hero image", hint: "The large banner at the top of the course page. Wide, at least 1600 × 600 pixels." }
};

// A course picture: upload, preview, replace or remove. value = "/uploads/course-images/…" or "".
const CourseImageField = ({ kind, value, onChange, disabled, program = "online" }) => {
    const t = useT();
    const { OnlineRequest, OfflineRequest } = useApi();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const k = KINDS[kind];

    const choose = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError(t("Upload a JPG, PNG or WebP picture"));
        setError("");
        setBusy(true);
        const form = new FormData();
        form.append("image", await shrink(file, k.maxWidth, k.maxHeight));
        const request = program === "offline" ? OfflineRequest : OnlineRequest;
        const res = await request("/manage/course-image", { body: form });
        setBusy(false);
        if (res.success) onChange(res.data.url);
        else setError(res.message);
    };

    return (
        <div>
            <p className="mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">{t(k.label)} <span className="font-normal text-gray-400">({t("optional")})</span></p>
            <div className={`relative overflow-hidden rounded-2xl border-2 border-dashed ${value ? "border-transparent" : "border-gray-300 dark:border-gray-700"} bg-gray-50 dark:bg-gray-800/50 ${k.aspect}`}>
                {value ? <img src={value} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    : <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 p-4 text-center text-sm text-gray-500 dark:text-gray-400"><ImagePlus className="h-7 w-7" /> {t("No picture yet")}</span>}
                {busy && <span className="absolute inset-0 flex items-center justify-center bg-black/40"><Loader2 className="h-7 w-7 animate-spin text-white" /></span>}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{t(k.hint)}</p>
            {!disabled && (
                <div className="mt-2 flex flex-wrap gap-2">
                    <label className="relative inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">
                        <ImagePlus className="h-4 w-4" /> {value ? t("Replace picture") : t("Upload picture")}
                        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={choose} disabled={busy} aria-label={t(k.label)} />
                    </label>
                    {value && (
                        <button type="button" onClick={() => onChange("")} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40">
                            <Trash2 className="h-4 w-4" /> {t("Remove")}</button>
                    )}
                </div>
            )}
            {error && <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>
    );
};

export default CourseImageField;
