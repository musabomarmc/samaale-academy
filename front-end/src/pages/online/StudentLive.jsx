import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarClock, ExternalLink, Loader2, PlayCircle, Radio, Video } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { primaryButton, secondaryButton, whenText } from "./teachingKit.jsx";
import { useT, verbatim } from "../../i18n/online.js";

// Live classes in a student's classroom: the next ones with a join button (it opens 15 minutes before), and recordings of past ones.
// Classes in the Samaale live room open inside the website; classes on Zoom / Google Meet / Teams open that service.
const StudentLive = ({ live }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const navigate = useNavigate();
    const [now, setNow] = useState(() => Date.now());
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const [passcode, setPasscode] = useState(null);

    // the join button appears by itself when a class opens
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 30000);
        return () => clearInterval(timer);
    }, []);

    const upcoming = (live?.upcoming || []).filter((c) => !c.cancelled);
    const past = (live?.past || []).filter((c) => c.recordingUrl).slice(0, 3);
    if (!upcoming.length && !past.length) return null;

    const join = async (item) => {
        setBusy(item._id);
        setError("");
        const res = await OnlineRequest(`/classroom/live/${item._id}/join`, { body: {} });
        setBusy("");
        if (!res.success) return setError(res.message);
        if (res.data.room) return navigate(res.data.room);
        setPasscode(res.data.passcode ? { id: item._id, code: res.data.passcode } : null);
        window.open(res.data.url, "_blank", "noopener,noreferrer");
    };

    return (
        <section className="rounded-3xl border border-gray-200/80 bg-white p-5 dark:border-gray-800 dark:bg-gray-900" aria-label={t("Live classes")}>
            <h2 className="flex items-center gap-2 font-bold text-gray-900 dark:text-white"><Radio className="h-5 w-5 text-red-500" /> {t("Live classes")}</h2>
            {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{t(error)}</p>}
            <ul className="mt-3 space-y-3">
                {upcoming.map((c) => {
                    // open from 15 minutes before the start until 15 minutes after the planned end
                    const open = !c.cancelled && now >= new Date(c.opensAt).getTime() && now <= new Date(c.endsAt).getTime() + 15 * 60000;
                    return (
                        <li key={c._id} className="flex flex-col gap-3 rounded-2xl border border-gray-200 p-4 dark:border-gray-800 sm:flex-row sm:items-center">
                            <span className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${c.state === "live" ? "bg-red-100 text-red-600 dark:bg-red-950/60" : "bg-blue-50 text-blue-600 dark:bg-blue-950/60"}`}>
                                {c.state === "live" ? <Radio className="h-5 w-5" /> : <CalendarClock className="h-5 w-5" />}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block font-semibold text-gray-900 dark:text-white">{verbatim(c.title)} {c.state === "live" && <span className="ml-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">{t("LIVE")}</span>}</span>
                                <span className="block text-sm text-gray-500 dark:text-gray-400">{whenText(c.startsAt)} · {t("{{n}} minutes", { n: c.durationMinutes })} · {c.platform === "samaale" ? t("Inside Samaale Academy") : t("Video call link")}</span>
                                {c.notes && <span className="mt-1 block text-sm text-gray-600 dark:text-gray-400">{verbatim(c.notes)}</span>}
                                {passcode?.id === c._id && <span className="mt-1 block text-sm font-semibold text-amber-700 dark:text-amber-300">{t("Passcode: {{code}}", { code: passcode.code })}</span>}
                            </span>
                            {open ? (
                                <button type="button" onClick={() => join(c)} disabled={busy === c._id} className={primaryButton}>
                                    {busy === c._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />} {t("Join class")}</button>
                            ) : (
                                <span className="text-xs text-gray-500 dark:text-gray-400">{t("The join button opens at {{time}}", { time: whenText(c.opensAt) })}</span>
                            )}
                        </li>
                    );
                })}
            </ul>
            {past.length > 0 && (
                <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">{t("Recordings")}</p>
                    <ul className="space-y-1.5">
                        {past.map((c) => (
                            <li key={c._id}><a href={c.recordingUrl} target="_blank" rel="noreferrer noopener" className={`${secondaryButton} w-full justify-start`}><PlayCircle className="h-4 w-4" /> {verbatim(c.title)} <span className="ml-auto text-xs font-normal text-gray-500">{whenText(c.startsAt)}</span> <ExternalLink className="h-3.5 w-3.5" /></a></li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
};

export default StudentLive;
