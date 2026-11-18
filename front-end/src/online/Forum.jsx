import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    MessagesSquare, ChevronLeft, Loader2, Pin, Lock, Unlock, CheckCircle2, Trash2, Pencil, Search, Send, Plus, MessageCircle
} from "lucide-react";
import { useApi } from "../context/api.context.jsx";
import { Page, EmptyState } from "../components/DashboardKit.jsx";
import Avatar from "../components/Avatar.jsx";
import { timeAgo } from "../components/notificationKit.jsx";
import { inputClass } from "./onlineKit.jsx";
import CourseBackLink from "./components/CourseBackLink.jsx";
import { useT, verbatim } from "../i18n/online.js";
import { confirmDialog } from "../components/ConfirmDialog.jsx";

const card = "rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900";
const button = "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:opacity-50";
const primary = `${button} bg-blue-600 text-white hover:bg-blue-700`;
const subtle = "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-gray-500 hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100";

const Message = ({ message, onClose }) => message && (
    <div role={message.ok ? "status" : "alert"} className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-sm ${message.ok ? "border-green-200 bg-green-50 text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300" : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"}`}>
        <span>{message.text}</span>
        <button type="button" onClick={onClose} className="opacity-60 hover:opacity-100">×</button>
    </div>
);

const Loading = () => <div className="flex justify-center py-10 sm:py-16"><Loader2 className="h-7 w-7 animate-spin text-gray-400" /></div>;

const Author = ({ author, at, edited }) => {
    const t = useT();
    if (!author) return <span className="text-xs text-gray-400">{t("Removed")}</span>;
    return (
        <div className="flex items-center gap-2 min-w-0">
            <Avatar user={author} size="sm" />
            <div className="min-w-0 text-xs">
                <span className="font-semibold text-gray-900 dark:text-white">{verbatim(author.fullName)}</span>
                {author.staff && <span className="ml-1.5 rounded-full bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-700 dark:bg-blue-950 dark:text-blue-300">{t(author.role === "admin" ? "Admin" : "Teacher")}</span>}
                <span className="block text-gray-500 dark:text-gray-400">{timeAgo(at)}{edited && ` · ${t("edited")}`}</span>
            </div>
        </div>
    );
};

// ---------- the courses whose forum this account can open ----------
const CourseList = () => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const [courses, setCourses] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        OnlineRequest("/forum", { method: "GET" }).then((res) => (res.success ? setCourses(res.data) : setError(res.message)));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <>
            <header>
                <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">{t("Course forum")}</h1>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t("Ask questions and help each other. Your teachers answer here too.")}</p>
            </header>
            {error && <Message message={{ ok: false, text: error }} onClose={() => setError("")} />}
            {!courses && !error ? <Loading /> : courses?.length === 0 ? (
                <EmptyState Icon={MessagesSquare} title={t("No course forums yet")} text={t("A course's forum opens once you are enrolled and the course fee is paid.")} />
            ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                    {courses?.map((c) => (
                        <Link key={c._id} to={`/online/forum/${c._id}`} className={`${card} transition hover:border-blue-300 hover:shadow-md dark:hover:border-blue-800`}>
                            <h2 className="font-bold text-gray-900 dark:text-white">{verbatim(c.title)}</h2>
                            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                                {t("{{n}} topics", { n: c.topics })}
                                {c.unanswered > 0 && <span className="ml-2 font-semibold text-amber-600 dark:text-amber-400">{t("{{n}} without a reply", { n: c.unanswered })}</span>}
                            </p>
                            {c.lastActivityAt && <p className="mt-1 text-xs text-gray-400">{t("Last activity {{when}}", { when: timeAgo(c.lastActivityAt) })}</p>}
                        </Link>
                    ))}
                </div>
            )}
        </>
    );
};

// ---------- the topics of one course ----------
const TopicList = ({ courseId }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState("");
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const [writing, setWriting] = useState(false);
    const [draft, setDraft] = useState({ title: "", body: "" });
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        let cancelled = false;
        const params = new URLSearchParams({ page: String(page), ...(filter && { filter }), ...(query && { search: query }) });
        OnlineRequest(`/forum/${courseId}?${params}`, { method: "GET" }).then((res) => {
            if (cancelled) return;
            if (res.success) setData(res.data);
            else setError(res.message);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId, filter, query, page]);

    useEffect(() => {
        const timer = setTimeout(() => { setPage(1); setQuery(search.trim()); }, 350);
        return () => clearTimeout(timer);
    }, [search]);

    const post = async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await OnlineRequest(`/forum/${courseId}`, { body: draft });
        setBusy(false);
        if (!res.success) return setMessage({ ok: false, text: res.message });
        navigate(`/online/forum/${courseId}/${res.data._id}`);
    };

    if (error) return <><BackLink to="/online/forum" label={t("All forums")} /><Message message={{ ok: false, text: error }} onClose={() => setError("")} /></>;
    if (!data) return <Loading />;

    return (
        <>
            <BackLink to="/online/forum" label={t("All forums")} />
            <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">{verbatim(data.course.title)}</h1>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t("Course forum")}</p>
                </div>
                {!writing && <button type="button" onClick={() => setWriting(true)} className={primary}><Plus className="h-4 w-4" /> {t("New topic")}</button>}
            </header>

            <Message message={message} onClose={() => setMessage(null)} />

            {writing && (
                <form onSubmit={post} className={`${card} space-y-3`}>
                    <input className={inputClass} placeholder={t("Title, e.g. My loop never stops")} maxLength={140} value={draft.title}
                        onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-label={t("Title")} autoFocus />
                    <textarea className={`${inputClass} min-h-32`} placeholder={t("Describe your question. Paste the code and the error message if you have one.")} maxLength={5000}
                        value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} aria-label={t("Message")} />
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setWriting(false)} className={`${button} text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800`}>{t("Cancel")}</button>
                        <button type="submit" disabled={busy || draft.title.trim().length < 3 || draft.body.trim().length < 2} className={primary}>
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {t("Post topic")}</button>
                    </div>
                </form>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input className={`${inputClass} pl-9`} placeholder={t("Search topics")} value={search} onChange={(e) => setSearch(e.target.value)} aria-label={t("Search topics")} />
                </div>
                <select className={`${inputClass} sm:w-48`} value={filter} onChange={(e) => { setPage(1); setFilter(e.target.value); }} aria-label={t("Show")}>
                    <option value="">{t("All topics")}</option>
                    <option value="unanswered">{t("Without a reply")}</option>
                    <option value="mine">{t("My topics")}</option>
                </select>
            </div>

            {data.topics.length === 0 ? (
                <EmptyState Icon={MessageCircle} title={t("No topics yet")} text={t("Start the conversation: ask the first question.")} />
            ) : (
                <ul className="space-y-2">
                    {data.topics.map((topic) => (
                        <li key={topic._id}>
                            <Link to={`/online/forum/${courseId}/${topic._id}`} className={`${card} block !p-4 transition hover:border-blue-300 dark:hover:border-blue-800`}>
                                <div className="flex items-start justify-between gap-3">
                                    <h2 className="font-semibold text-gray-900 dark:text-white">
                                        {topic.pinned && <Pin className="mr-1 inline h-4 w-4 text-blue-600" aria-label={t("Pinned")} />}
                                        {topic.locked && <Lock className="mr-1 inline h-4 w-4 text-gray-400" aria-label={t("Closed")} />}
                                        {verbatim(topic.title)}
                                    </h2>
                                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${topic.answer ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300" : topic.replyCount ? "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"}`}>
                                        {topic.answer ? t("Answered") : t("{{n}} replies", { n: topic.replyCount })}
                                    </span>
                                </div>
                                <p className="mt-1 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">{verbatim(topic.body)}</p>
                                <p className="mt-2 text-xs text-gray-400">{topic.author?.fullName && verbatim(topic.author.fullName)} · {timeAgo(topic.lastActivityAt)}</p>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            {data.pages > 1 && (
                <div className="flex items-center justify-center gap-3 text-sm">
                    <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className={subtle}>{t("Previous")}</button>
                    <span className="text-gray-500">{t("Page {{n}} of {{total}}", { n: page, total: data.pages })}</span>
                    <button type="button" disabled={page >= data.pages} onClick={() => setPage(page + 1)} className={subtle}>{t("Next")}</button>
                </div>
            )}
        </>
    );
};

// ---------- one topic and its replies ----------
const Post = ({ post, isAnswer, canMarkAnswer, isTopic, onEdit, onRemove, onAnswer }) => {
    const t = useT();
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState({ title: post.title || "", body: post.body });
    const save = async () => { if (await onEdit(post, draft)) setEditing(false); };

    return (
        <article className={`${card} ${isAnswer ? "!border-green-300 dark:!border-green-800" : ""}`}>
            <div className="flex items-start justify-between gap-3">
                <Author author={post.author} at={post.createdAt} edited={!!post.editedAt} />
                {isAnswer && <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700 dark:bg-green-950 dark:text-green-300"><CheckCircle2 className="h-3.5 w-3.5" /> {t("Answer")}</span>}
            </div>
            {post.deleted ? (
                <p className="mt-3 text-sm italic text-gray-400">{t("This post was removed.")}</p>
            ) : editing ? (
                <div className="mt-3 space-y-2">
                    {isTopic && <input className={inputClass} value={draft.title} maxLength={140} onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-label={t("Title")} />}
                    <textarea className={`${inputClass} min-h-28`} value={draft.body} maxLength={5000} onChange={(e) => setDraft({ ...draft, body: e.target.value })} aria-label={t("Message")} />
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setEditing(false)} className={subtle}>{t("Cancel")}</button>
                        <button type="button" onClick={save} className={primary}>{t("Save")}</button>
                    </div>
                </div>
            ) : (
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-800 dark:text-gray-200">{verbatim(post.body)}</p>
            )}
            {!post.deleted && !editing && (post.canEdit || post.canRemove || (canMarkAnswer && !isTopic)) && (
                <div className="mt-3 flex flex-wrap gap-1 border-t border-gray-100 pt-2 dark:border-gray-800">
                    {canMarkAnswer && !isTopic && (
                        <button type="button" onClick={() => onAnswer(isAnswer ? null : post._id)} className={subtle}>
                            <CheckCircle2 className="h-3.5 w-3.5" /> {isAnswer ? t("Unmark answer") : t("Mark as answer")}</button>
                    )}
                    {post.canEdit && <button type="button" onClick={() => setEditing(true)} className={subtle}><Pencil className="h-3.5 w-3.5" /> {t("Edit")}</button>}
                    {post.canRemove && <button type="button" onClick={() => onRemove(post)} className={`${subtle} hover:!text-red-600`}><Trash2 className="h-3.5 w-3.5" /> {t("Remove")}</button>}
                </div>
            )}
        </article>
    );
};

const TopicView = ({ courseId, topicId }) => {
    const t = useT();
    const { OnlineRequest } = useApi();
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [reply, setReply] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    const load = () => OnlineRequest(`/forum/topics/${topicId}`, { method: "GET" }).then((res) => (res.success ? setData(res.data) : setError(res.message)));
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [topicId]);

    const send = async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await OnlineRequest(`/forum/topics/${topicId}/replies`, { body: { body: reply } });
        setBusy(false);
        if (!res.success) return setMessage({ ok: false, text: res.message });
        setReply("");
        setData((d) => ({ ...d, replies: [...d.replies, res.data] }));
    };

    const edit = async (post, draft) => {
        const res = await OnlineRequest(`/forum/posts/${post._id}`, { method: "PATCH", body: post.thread ? { body: draft.body } : draft });
        if (!res.success) { setMessage({ ok: false, text: res.message }); return false; }
        await load();
        return true;
    };

    const remove = async (post) => {
        if (!await confirmDialog(post.thread ? t("Remove this reply?") : t("Remove this topic and its conversation?"))) return;
        const res = await OnlineRequest(`/forum/posts/${post._id}`, { method: "DELETE" });
        if (!res.success) return setMessage({ ok: false, text: res.message });
        if (!post.thread) return navigate(`/online/forum/${courseId}`, { replace: true });
        await load();
    };

    const moderate = async (changes) => {
        const res = await OnlineRequest(`/forum/topics/${topicId}`, { method: "PATCH", body: changes });
        if (!res.success) return setMessage({ ok: false, text: res.message });
        setData((d) => ({ ...d, topic: { ...d.topic, ...res.data } }));
    };

    const back = <BackLink to={`/online/forum/${courseId}`} label={data ? verbatim(data.course.title) : t("Back to the topics")} />;
    if (error) return <>{back}<Message message={{ ok: false, text: error }} onClose={() => setError("")} /></>;
    if (!data) return <Loading />;
    const { topic, replies, canModerate, canMarkAnswer } = data;

    return (
        <>
            {back}
            <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
                    {topic.pinned && <Pin className="mr-1.5 inline h-5 w-5 text-blue-600" />}{verbatim(topic.title)}
                </h1>
                {canModerate && (
                    <div className="flex shrink-0 gap-1">
                        <button type="button" onClick={() => moderate({ pinned: !topic.pinned })} className={subtle}><Pin className="h-3.5 w-3.5" /> {topic.pinned ? t("Unpin") : t("Pin")}</button>
                        <button type="button" onClick={() => moderate({ locked: !topic.locked })} className={subtle}>
                            {topic.locked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />} {topic.locked ? t("Reopen") : t("Close")}</button>
                    </div>
                )}
            </header>

            <Message message={message} onClose={() => setMessage(null)} />

            <Post post={topic} isTopic onEdit={edit} onRemove={remove} />

            <h2 className="pt-2 text-sm font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">{t("{{n}} replies", { n: replies.length })}</h2>
            <div className="space-y-3">
                {replies.map((r) => (
                    <Post key={r._id} post={r} isAnswer={String(topic.answer) === String(r._id)} canMarkAnswer={canMarkAnswer}
                        onEdit={edit} onRemove={remove} onAnswer={(answer) => moderate({ answer })} />
                ))}
            </div>

            {topic.locked && !canModerate ? (
                <p className="flex items-center gap-2 rounded-xl bg-gray-50 p-4 text-sm text-gray-600 dark:bg-gray-900 dark:text-gray-400"><Lock className="h-4 w-4" /> {t("This topic is closed for replies")}</p>
            ) : (
                <form onSubmit={send} className={`${card} space-y-3`}>
                    <textarea className={`${inputClass} min-h-28`} placeholder={t("Write a reply…")} maxLength={5000} value={reply}
                        onChange={(e) => setReply(e.target.value)} aria-label={t("Your reply")} />
                    <div className="flex justify-end">
                        <button type="submit" disabled={busy || reply.trim().length < 2} className={primary}>
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {t("Reply")}</button>
                    </div>
                </form>
            )}
        </>
    );
};

const BackLink = ({ to, label }) => (
    <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-100">
        <ChevronLeft className="h-4 w-4" /> {label}
    </Link>
);

// /online/forum → courses · /online/forum/:courseId → topics · /online/forum/:courseId/:topicId → conversation
const Forum = () => {
    const { courseId, topicId } = useParams();
    return (
        <Page>
            <div className="mx-auto w-full max-w-3xl space-y-5">
                <CourseBackLink courseId={courseId} />
                {topicId ? <TopicView courseId={courseId} topicId={topicId} /> : courseId ? <TopicList key={courseId} courseId={courseId} /> : <CourseList />}
            </div>
        </Page>
    );
};

export default Forum;
