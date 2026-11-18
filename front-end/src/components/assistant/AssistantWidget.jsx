import { useEffect, useRef, useState } from "react";
import { Sparkles, X, Send, Square, RotateCcw, MessageCircle } from "lucide-react";
import { BsWhatsapp } from "react-icons/bs";
import ChatMarkdown from "./ChatMarkdown.jsx";
import { whatsappLink } from "../../config/site.js";
import LogoMark from "../../../public/brand/logo-mark.png";
import { useT, languageHeaders } from "../../i18n/online.js";

const STORAGE_KEY = "samaale-assistant";
const OPEN_EVENT = "samaale:open-assistant";
const MAX_CHARS = 2000;

const SUGGESTIONS = [
    "Which course should I start with?",
    "How do I pay with EVC Plus?",
    "What's included in the free trial?",
    "Explain JavaScript promises simply"
];

// Opens the chat from anywhere, optionally with a question: openAssistant("How do I…?")
// eslint-disable-next-line react-refresh/only-export-components
export const openAssistant = (prompt) => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { prompt } }));

const load = () => {
    try {
        return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
};

const TypingDots = () => {
    const t = useT();

    return (
        <span className="inline-flex gap-1 py-1" aria-label={t("Samaale AI is typing")}>
            {[0, 150, 300].map((delay) => (
                <span key={delay} className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: `${delay}ms` }} />
            ))}
        </span>
    );
};

const AssistantWidget = () => {
    const t = useT();
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState(load); // [{ role, content, error? }]
    const [input, setInput] = useState("");
    const [busy, setBusy] = useState(false);
    const abortRef = useRef(null);
    const listRef = useRef(null);
    const inputRef = useRef(null);
    const sendRef = useRef(null);

    useEffect(() => {
        try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30))); } catch { /* storage unavailable */ }
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        const onOpen = (e) => {
            setOpen(true);
            if (e.detail?.prompt) setTimeout(() => sendRef.current?.(e.detail.prompt), 50);
        };
        const onKey = (e) => e.key === "Escape" && setOpen(false);
        window.addEventListener(OPEN_EVENT, onOpen);
        window.addEventListener("keydown", onKey);
        return () => {
            window.removeEventListener(OPEN_EVENT, onOpen);
            window.removeEventListener("keydown", onKey);
        };
    }, []);

    useEffect(() => {
        if (open) setTimeout(() => inputRef.current?.focus(), 100);
    }, [open]);

    const send = async (text) => {
        const question = text.trim().slice(0, MAX_CHARS);
        if (!question || busy) return;
        const history = [...messages.filter((m) => !m.error), { role: "user", content: question }];
        setMessages([...history, { role: "assistant", content: "" }]);
        setInput("");
        setBusy(true);

        const controller = new AbortController();
        abortRef.current = controller;
        const update = (fn) => setMessages((all) => {
            const copy = [...all];
            copy[copy.length - 1] = fn(copy[copy.length - 1]);
            return copy;
        });

        try {
            const res = await fetch("/api/assistant/chat", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json", ...languageHeaders() },
                body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })) }),
                signal: controller.signal
            });

            if (!res.ok || !res.body) {
                const data = await res.json().catch(() => ({}));
                update(() => ({ role: "assistant", content: t(data.message || "Sorry, something went wrong. Please try again."), error: true }));
                return;
            }

            // Server-Sent Events: "data: {...}\n\n"
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buffer = "";
            for (;;) {
                const { value, done } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const events = buffer.split("\n\n");
                buffer = events.pop();
                for (const event of events) {
                    const line = event.split("\n").find((l) => l.startsWith("data: "));
                    if (!line) continue;
                    const data = JSON.parse(line.slice(6));
                    if (data.text) update((m) => ({ ...m, content: m.content + data.text }));
                    if (data.error) update((m) => ({ role: "assistant", content: m.content ? `${m.content}\n\n${data.error}` : data.error, error: !m.content }));
                }
            }
        } catch (error) {
            if (error.name !== "AbortError") update(() => ({ role: "assistant", content: t("Couldn't reach Samaale AI. Check your connection and try again."), error: true }));
        } finally {
            setBusy(false);
            abortRef.current = null;
            // Drop an empty reply if the user stopped before any text arrived
            setMessages((all) => (all.length && !all[all.length - 1].content ? all.slice(0, -1) : all));
        }
    };
    sendRef.current = send;

    const stop = () => abortRef.current?.abort();
    const reset = () => {
        stop();
        setMessages([]);
    };

    return (
        <div className="print:hidden">
            {/* Launcher */}
            {!open && (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label={t("Chat with Samaale AI")}
                    data-print-hide className="group fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-full bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 py-3 pl-3 pr-3 sm:pr-5 text-white shadow-xl shadow-indigo-600/30 hover:-translate-y-0.5 transition"
                >
                    <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
                        <span className="absolute inset-0 rounded-full bg-white/30 animate-ping [animation-duration:2.4s]" />
                        <Sparkles className="relative h-5 w-5" />
                    </span>
                    <span className="hidden sm:block text-sm font-semibold">{t("Ask Samaale AI")}</span>
                </button>
            )}

            {/* Panel */}
            {open && (
                <section
                    role="dialog"
                    aria-label={t("Samaale AI assistant")}
                    className="fixed z-[60] inset-0 sm:inset-auto sm:bottom-5 sm:right-5 sm:w-[400px] sm:h-[min(640px,calc(100dvh-2.5rem))] flex flex-col bg-white dark:bg-slate-900 sm:rounded-3xl shadow-2xl ring-1 ring-black/10 dark:ring-white/10 overflow-hidden animate-fade-in"
                >
                    <header className="relative flex items-center gap-3 px-4 py-3.5 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white">
                        <span className="relative">
                            <img src={LogoMark} alt="" className="h-10 w-10 rounded-full bg-white/95 p-1" />
                            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
                        </span>
                        <div className="flex-1 min-w-0">
                            <p className="font-bold leading-tight">{t("Samaale AI")}</p>
                            <p className="text-xs text-blue-200/80">{t("Online · here to help any time")}</p>
                        </div>
                        {messages.length > 0 && (
                            <button type="button" onClick={reset} aria-label={t("Start a new chat")} title={t("New chat")} className="p-2 rounded-lg text-blue-100 hover:bg-white/10"><RotateCcw className="h-4 w-4" /></button>
                        )}
                        <button type="button" onClick={() => setOpen(false)} aria-label={t("Close chat")} className="p-2 rounded-lg text-blue-100 hover:bg-white/10"><X className="h-5 w-5" /></button>
                    </header>

                    <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-slate-50 dark:bg-slate-950/40" aria-live="polite">
                        {messages.length === 0 ? (
                            <div className="text-center pt-4">
                                <span className="inline-flex p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-indigo-500/30"><Sparkles className="h-6 w-6" /></span>
                                <h2 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-white">{t("Salaan! How can I help?")}</h2>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 px-4">{t("Ask about courses, plans and payments — or get help with your code. I reply in Somali or English.")}</p>
                                <div className="mt-5 flex flex-col gap-2">
                                    {SUGGESTIONS.map((s) => (
                                        <button key={s} type="button" onClick={() => send(t(s))}
                                            className="text-left text-sm px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 dark:hover:text-sky-300 transition">
                                            {t(s)}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : messages.map((m, index) => (
                            m.role === "user" ? (
                                <div key={index} className="flex justify-end">
                                    <p className="max-w-[85%] rounded-2xl rounded-br-md bg-blue-600 text-white px-3.5 py-2.5 text-sm whitespace-pre-wrap break-words">{m.content}</p>
                                </div>
                            ) : (
                                <div key={index} className="flex gap-2.5">
                                    <img src={LogoMark} alt="" className="h-7 w-7 rounded-full bg-white p-0.5 ring-1 ring-slate-200 dark:ring-slate-700 flex-shrink-0 mt-0.5" />
                                    <div className={`max-w-[85%] min-w-0 rounded-2xl rounded-tl-md px-3.5 py-2.5 ${m.error ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300" : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 ring-1 ring-slate-200 dark:ring-slate-700"}`}>
                                        {m.content ? <ChatMarkdown text={m.content} /> : <TypingDots />}
                                        {m.error && (
                                            <a href={whatsappLink()} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-green-700 dark:text-green-400">
                                                <BsWhatsapp className="h-3.5 w-3.5" /> {t("Chat with us on WhatsApp")}</a>
                                        )}
                                    </div>
                                </div>
                            )
                        ))}
                    </div>

                    <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="border-t border-slate-200 dark:border-slate-800 p-3 bg-white dark:bg-slate-900">
                        <div className="flex items-end gap-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 focus-within:ring-2 focus-within:ring-blue-500">
                            <MessageCircle className="h-5 w-5 text-slate-400 mb-1.5 flex-shrink-0" />
                            <textarea
                                ref={inputRef}
                                rows={1}
                                value={input}
                                maxLength={MAX_CHARS}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                        e.preventDefault();
                                        send(input);
                                    }
                                }}
                                placeholder={t("Ask anything…")}
                                aria-label={t("Message Samaale AI")}
                                className="flex-1 resize-none bg-transparent outline-none text-sm text-slate-900 dark:text-white placeholder-slate-400 max-h-32 py-1.5"
                                style={{ height: "auto" }}
                                onInput={(e) => { e.target.style.height = "auto"; e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`; }}
                            />
                            {busy ? (
                                <button type="button" onClick={stop} aria-label={t("Stop")} className="p-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900"><Square className="h-4 w-4" /></button>
                            ) : (
                                <button type="submit" disabled={!input.trim()} aria-label={t("Send")} className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40"><Send className="h-4 w-4" /></button>
                            )}
                        </div>
                        <p className="mt-2 text-[11px] text-center text-slate-400">{t("AI can make mistakes. For payments or account problems, contact us.")}</p>
                    </form>
                </section>
            )}
        </div>
    );
};

export default AssistantWidget;
