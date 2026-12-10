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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/store";

function formatTokens(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

function ChatInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const conversationId = searchParams.get("id");

  const {
    selectedModelId,
    selectedModelName,
    conversations,
    createConversation,
    addMessage,
    setActiveConversationId,
    setConversationModel,
    files,
  } = useAppStore();

  const localConv = conversations.find((c) => c.id === conversationId) || null;

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayModel =
    localConv?.modelName ||
    localConv?.modelId ||
    selectedModelName ||
    selectedModelId;

  useEffect(() => {
    if (conversationId) {
      setActiveConversationId(conversationId);
      // Sync model into conversation if missing
      if (localConv && !localConv.modelId && selectedModelId) {
        setConversationModel(
          conversationId,
          selectedModelId,
          selectedModelName || undefined
        );
      }
    }
  }, [
    conversationId,
    localConv,
    selectedModelId,
    selectedModelName,
    setActiveConversationId,
    setConversationModel,
  ]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localConv?.messages?.length]);

  const ensureConversation = (): string => {
    if (conversationId && localConv) return conversationId;
    if (conversationId) return conversationId;
    const id = createConversation(selectedModelId, selectedModelName);
    router.replace(`/chat?id=${id}`);
    return id;
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    const id = ensureConversation();
    addMessage(id, { role: "user", content: text });

    // Best-effort API sync
    try {
      await fetch(`/api/conversations/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "user",
          content: text,
          modelId: selectedModelId,
        }),
      });
    } catch {
      // local-only is fine
    }

    // Placeholder assistant note (real streaming = next priority)
    // Keep UI responsive without fake success
    setSending(false);
  };

  const handleCopy = async (content: string, id: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      /* ignore */
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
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
    (localConv?.totalTokensIn ?? 0) + (localConv?.totalTokensOut ?? 0);

  const messages = localConv?.messages ?? [];

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--header)] px-3 py-2.5 backdrop-blur-md md:px-4">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold">
            {localConv?.title || "گفتگوی جدید"}
          </h1>
          <p className="truncate text-[11px] text-[var(--muted)] ltr-iso" dir="ltr">
            {displayModel || "مدلی انتخاب نشده — از بخش مدل‌ها انتخاب کنید"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {totalTokens > 0 && (
            <span className="rounded-full bg-[var(--border-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)] tabular-nums">
              {formatTokens(totalTokens)} tok
            </span>
          )}
          <button
            onClick={() => router.push("/models")}
            className="flex items-center gap-1 rounded-lg bg-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium"
          >
            <Sparkles className="h-3 w-3 text-orange-500" />
            {displayModel ? "تغییر مدل" : "انتخاب مدل"}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-3 py-4 md:px-6">
        {messages.length === 0 && (
          <div className="mx-auto max-w-md pt-10">
            <div className="card p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--border-subtle)]">
                <Sparkles className="h-5 w-5 text-[var(--muted)]" />
              </div>
              <h2 className="mb-1 text-base font-semibold">شروع گفتگو</h2>
              <p className="text-xs leading-relaxed text-[var(--muted)]">
                {displayModel
                  ? `مدل فعال: ${displayModel}`
                  : "ابتدا از بخش «مدل‌ها» یک مدل انتخاب کنید."}
              </p>
              {!displayModel && (
                <button
                  onClick={() => router.push("/models")}
                  className="mt-4 rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
                >
                  رفتن به مدل‌ها
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mx-auto flex max-w-2xl flex-col gap-4">
          {messages.map((msg) => (
            <div key={msg.id} className="group flex flex-col gap-1">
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
              </div>
              <div className="flex items-center gap-1 px-1 opacity-70 transition group-hover:opacity-100">
                <button
                  onClick={() => handleCopy(msg.content, msg.id)}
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

      <div className="border-t border-[var(--border)] bg-[var(--header)] px-3 pt-2 backdrop-blur-md safe-pb md:px-4">
        <div className="mx-auto max-w-2xl">
          {files.length > 0 && (
            <p className="mb-1 text-[10px] text-[var(--muted)]">
              {files.length} فایل در workspace · از بخش فایل‌ها مدیریت کنید
            </p>
          )}
          <div className="card flex items-end gap-2 p-2 shadow-sm">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--muted)] transition active:bg-[var(--border-subtle)]"
              title="پیوست فایل"
            >
              <Paperclip className="h-5 w-5" strokeWidth={1.75} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={() => router.push("/files")}
            />

            <textarea
              ref={textareaRef}
              value={input}
              onChange={onInput}
              onKeyDown={handleKeyDown}
              placeholder="پیام… (Ctrl+Enter ارسال)"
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
            ذخیره محلی فعال · مدل و تاریخچه پس از بستن مرورگر می‌مانند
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
