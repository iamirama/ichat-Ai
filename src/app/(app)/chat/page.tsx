"use client";

import { useCallback, useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Send,
  Paperclip,
  Square,
  Copy,
  Check,
  Loader2,
  Sparkles,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ToolCall = {
  id: string;
  serverName: string;
  toolName: string;
  arguments: string;
  result: string | null;
  status: string;
  durationMs: number | null;
  error: string | null;
};

type Message = {
  id: string;
  role: string;
  content: string;
  modelId: string | null;
  tokensIn: number | null;
  tokensOut: number | null;
  status: string;
  createdAt: string;
  toolCalls?: ToolCall[];
};

type Conversation = {
  id: string;
  title: string | null;
  modelId: string | null;
  totalTokensIn: number;
  totalTokensOut: number;
  summary: string | null;
  messages: Message[];
};

function formatTokens(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

function ChatInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const conversationId = searchParams.get("id");

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const loadConversation = useCallback(
    async (id: string) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/conversations/${id}`);
        if (res.ok) {
          const data = await res.json();
          setConversation(data);
        } else {
          setConversation(null);
        }
      } catch {
        setConversation(null);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (conversationId) {
      loadConversation(conversationId);
    } else {
      setConversation(null);
    }
  }, [conversationId, loadConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages, scrollToBottom]);

  const ensureConversation = async (): Promise<string | null> => {
    if (conversationId) return conversationId;
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) return null;
      const conv = await res.json();
      window.dispatchEvent(new Event("conversations:refresh"));
      router.replace(`/chat?id=${conv.id}`);
      return conv.id as string;
    } catch {
      return null;
    }
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) return;

    setSending(true);
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    const id = await ensureConversation();
    if (!id) {
      setSending(false);
      return;
    }

    // Optimistic user message
    const tempUser: Message = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: text,
      modelId: null,
      tokensIn: null,
      tokensOut: null,
      status: "complete",
      createdAt: new Date().toISOString(),
    };

    setConversation((prev) =>
      prev
        ? {
            ...prev,
            messages: [...prev.messages, tempUser],
          }
        : {
            id,
            title: text.slice(0, 60),
            modelId: null,
            totalTokensIn: 0,
            totalTokensOut: 0,
            summary: null,
            messages: [tempUser],
          }
    );

    try {
      // Save user message
      const res = await fetch(`/api/conversations/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "user",
          content: text,
        }),
      });

      if (res.ok) {
        // Reload to get real IDs and updated title/tokens
        await loadConversation(id);
        window.dispatchEvent(new Event("conversations:refresh"));
      }

      // NOTE: Real model streaming (Priority 2) will go here.
      // For now we only persist the user message.
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (msg: Message) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // silent
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const onInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  };

  const totalTokens =
    (conversation?.totalTokensIn ?? 0) + (conversation?.totalTokensOut ?? 0);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <header className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--header)] px-3 py-2.5 backdrop-blur-md md:px-4">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold">
            {conversation?.title || "گفتگوی جدید"}
          </h1>
          <p className="truncate text-[11px] text-[var(--muted)]">
            {conversation?.modelId || "مدل انتخاب نشده"}
          </p>
        </div>

        {/* Tiny token usage */}
        <div className="flex shrink-0 items-center gap-2">
          {totalTokens > 0 && (
            <span
              className="rounded-full bg-[var(--border-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)] tabular-nums"
              title={`ورودی: ${conversation?.totalTokensIn ?? 0} · خروجی: ${conversation?.totalTokensOut ?? 0}`}
            >
              {formatTokens(totalTokens)} tok
            </span>
          )}
          <button className="hidden items-center gap-1 rounded-lg bg-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium sm:flex">
            <Sparkles className="h-3 w-3 text-orange-500" />
            مدل
          </button>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-4 md:px-6">
        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--muted)]" />
          </div>
        )}

        {!loading && (!conversation || conversation.messages.length === 0) && (
          <div className="mx-auto max-w-md pt-12">
            <div className="card p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--border-subtle)]">
                <Sparkles className="h-5 w-5 text-[var(--muted)]" />
              </div>
              <h2 className="mb-1 text-base font-semibold">شروع گفتگو</h2>
              <p className="text-xs leading-relaxed text-[var(--muted)]">
                پیام‌ها در دیتابیس ذخیره می‌شوند. می‌توانید بعداً همین چت را
                ادامه دهید.
              </p>
            </div>
          </div>
        )}

        <div className="mx-auto flex max-w-2xl flex-col gap-4">
          {conversation?.messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                "group flex flex-col gap-1",
                msg.role === "user" ? "items-start" : "items-start"
              )}
            >
              {/* Role label */}
              <span className="px-1 text-[10px] font-medium text-[var(--muted)]">
                {msg.role === "user" ? "شما" : "دستیار"}
              </span>

              <div
                className={cn(
                  "relative max-w-[92%] px-3.5 py-2.5 text-sm leading-relaxed",
                  msg.role === "user" ? "bubble-user" : "bubble-assistant"
                )}
              >
                <div className="bidi-auto whitespace-pre-wrap break-words" dir="auto">
                  {msg.content}
                </div>

                {/* Tool calls cards */}
                {msg.toolCalls && msg.toolCalls.length > 0 && (
                  <div className="mt-2 space-y-1.5 border-t border-white/10 pt-2 dark:border-white/5">
                    {msg.toolCalls.map((tc) => (
                      <div
                        key={tc.id}
                        className="rounded-lg bg-black/10 px-2.5 py-1.5 text-[11px] dark:bg-white/5"
                      >
                        <div className="flex items-center gap-1.5 font-medium">
                          <span className="ltr-iso" dir="ltr">
                            {tc.serverName}/{tc.toolName}
                          </span>
                          <span
                            className={cn(
                              "rounded px-1 text-[9px]",
                              tc.status === "success"
                                ? "bg-emerald-500/20 text-emerald-400"
                                : tc.status === "error"
                                  ? "bg-red-500/20 text-red-400"
                                  : "bg-zinc-500/20"
                            )}
                          >
                            {tc.status}
                          </span>
                          {tc.durationMs != null && (
                            <span className="text-[var(--muted)]">
                              {tc.durationMs}ms
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 px-1 opacity-70 transition group-hover:opacity-100">
                <button
                  onClick={() => handleCopy(msg)}
                  className="flex h-7 items-center gap-1 rounded-lg px-1.5 text-[10px] text-[var(--muted)] hover:bg-[var(--border-subtle)]"
                >
                  {copiedId === msg.id ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  کپی
                </button>
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Composer — mobile optimized */}
      <div className="border-t border-[var(--border)] bg-[var(--header)] px-3 pt-2 backdrop-blur-md safe-pb md:px-4">
        <div className="mx-auto max-w-2xl">
          <div className="card flex items-end gap-2 p-2 shadow-sm">
            <button
              type="button"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--muted)] transition active:bg-[var(--border-subtle)]"
              title="پیوست"
            >
              <Paperclip className="h-5 w-5" strokeWidth={1.75} />
            </button>

            <textarea
              ref={textareaRef}
              value={input}
              onChange={onInput}
              onKeyDown={handleKeyDown}
              placeholder="پیام… (Enter ارسال)"
              rows={1}
              className="bidi-auto max-h-40 min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
              dir="auto"
              disabled={sending}
            />

            {sending ? (
              <button
                type="button"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/90 text-white"
                title="توقف"
              >
                <Square className="h-4 w-4 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white transition enabled:active:scale-95 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
              >
                <Send className="h-4 w-4" strokeWidth={2} />
              </button>
            )}
          </div>
          <p className="py-1.5 text-center text-[10px] text-[var(--muted)]">
            پیام‌ها در دیتابیس ذخیره می‌شوند · Context Compaction فعال است
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--muted)]" />
        </div>
      }
    >
      <ChatInner />
    </Suspense>
  );
}
