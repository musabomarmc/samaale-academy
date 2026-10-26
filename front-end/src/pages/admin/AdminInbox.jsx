import { useEffect, useState } from "react";
import { Inbox, Mail, Check, Reply } from "lucide-react";
import { useApi } from "../../context/api.context.jsx";
import { Panel, EmptyState } from "../../components/DashboardKit.jsx";
import { useT } from "../../i18n/online.js";

// Contact-form messages for admins, newest first
const AdminInbox = () => {
    const t = useT();
    const { AdminRequest } = useApi();
    const [result, setResult] = useState(null);
    const [open, setOpen] = useState(null);

    useEffect(() => {
        AdminRequest("/messages", { method: "GET" }).then(setResult);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const markRead = async (message) => {
        const res = await AdminRequest(`/messages/${message._id}`, { method: "PATCH", body: { read: true } });
        if (res.success) {
            setResult((r) => ({ ...r, unread: Math.max(0, r.unread - 1), data: r.data.map((m) => (m._id === message._id ? res.data : m)) }));
        }
    };

    const messages = result?.data || [];

    return (
        <Panel
            title={<span className="flex items-center gap-2">{t("Inbox")} {result?.unread > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-blue-600 text-white">{t("{{n}} new", { n: result.unread })}</span>}</span>}
            action={<Inbox className="h-4 w-4 text-gray-400" />}
        >
            {!result ? null : messages.length === 0 ? (
                <EmptyState Icon={Mail} title={t("No messages yet")} text={t("Messages sent from the contact page appear here.")} />
            ) : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-800 -my-2">
                    {messages.slice(0, 8).map((m) => (
                        <li key={m._id} className="py-3">
                            <button type="button" onClick={() => setOpen(open === m._id ? null : m._id)} aria-expanded={open === m._id} className="w-full text-left flex items-start gap-3">
                                <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${m.read ? "bg-transparent" : "bg-blue-500"}`} aria-label={m.read ? undefined : t("Unread")} />
                                <span className="flex-1 min-w-0">
                                    <span className={`block text-sm truncate ${m.read ? "text-gray-700 dark:text-gray-300" : "font-semibold text-gray-900 dark:text-white"}`}>{m.subject}</span>
                                    <span className="block text-xs text-gray-500 dark:text-gray-400 truncate">{m.email} · {new Date(m.createdAt).toLocaleString()}</span>
                                </span>
                            </button>
                            {open === m._id && (
                                <div className="mt-3 ml-5 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/60">
                                    <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words">{m.message}</p>
                                    <div className="flex gap-2 mt-4">
                                        <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold">
                                            <Reply className="h-3.5 w-3.5" /> {t("Reply by email")}</a>
                                        {!m.read && (
                                            <button type="button" onClick={() => markRead(m)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200">
                                                <Check className="h-3.5 w-3.5" /> {t("Mark as read")}</button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </Panel>
    );
};

export default AdminInbox;
