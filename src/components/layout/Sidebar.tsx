"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  MessageSquare,
  Server,
  Cpu,
  FolderOpen,
  Settings,
  Sparkles,
  Plus,
  X,
  Trash2,
  Moon,
  Sun,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { useTheme } from "@/components/providers/ThemeProvider";

type ConversationItem = {
  id: string;
  title: string | null;
  modelId: string | null;
  totalTokensIn: number;
  totalTokensOut: number;
  lastMessageAt: string;
  _count?: { messages: number };
};

const navItems = [
  { href: "/chat", label: "چت", icon: MessageSquare },
  { href: "/mcp", label: "MCP", icon: Server },
  { href: "/models", label: "مدل‌ها", icon: Cpu },
  { href: "/files", label: "فایل‌ها", icon: FolderOpen },
];

const secondaryItems = [
  { href: "/openrouter", label: "OpenRouter", icon: Sparkles },
  { href: "/settings", label: "تنظیمات", icon: Settings },
];

type SidebarProps = {
  open: boolean;
  onClose: () => void;
  activeConversationId?: string | null;
  onSelectConversation?: (id: string) => void;
  onNewChat?: () => void;
};

export function Sidebar({
  open,
  onClose,
  activeConversationId,
  onSelectConversation,
  onNewChat,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolved, toggle } = useTheme();
  const {
    conversations: localConversations,
    createConversation,
    deleteConversation,
    activeConversationId: storeActiveId,
    setActiveConversationId,
    selectedModelId,
    selectedModelName,
  } = useAppStore();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/conversations");
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open || pathname.startsWith("/chat")) {
      loadConversations();
    }
  }, [open, pathname, loadConversations]);

  useEffect(() => {
    const handler = () => loadConversations();
    window.addEventListener("conversations:refresh", handler);
    return () => window.removeEventListener("conversations:refresh", handler);
  }, [loadConversations]);

  const handleNew = async () => {
    if (onNewChat) {
      onNewChat();
      onClose();
      return;
    }
    // Always create locally first (works offline / free plan)
    const id = createConversation(selectedModelId, selectedModelName);
    // Best-effort sync to API/Prisma
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "گفتگوی جدید",
          modelId: selectedModelId,
        }),
      });
      if (res.ok) {
        const conv = await res.json();
        // Prefer server id if available
        setActiveConversationId(conv.id);
        router.push(`/chat?id=${conv.id}`);
        window.dispatchEvent(new Event("conversations:refresh"));
        onClose();
        return;
      }
    } catch {
      // fall through to local
    }
    router.push(`/chat?id=${id}`);
    onClose();
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (!confirm("این گفتگو حذف شود؟")) return;
    deleteConversation(id);
    setConversations((prev) => prev.filter((c) => c.id !== id));
    try {
      await fetch(`/api/conversations/${id}`, { method: "DELETE" });
    } catch {
      // silent
    }
    if (activeConversationId === id || storeActiveId === id) {
      router.push("/chat");
    }
  };

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      const now = new Date();
      const diff = now.getTime() - d.getTime();
      if (diff < 86400000) {
        return d.toLocaleTimeString("fa-IR", {
          hour: "2-digit",
          minute: "2-digit",
        });
      }
      return d.toLocaleDateString("fa-IR", {
        month: "short",
        day: "numeric",
      });
    } catch {
      return "";
    }
  };

  return (
    <>
      <div
        className={cn(
          "sidebar-overlay fixed inset-0 z-40 bg-black/50 md:hidden",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
        aria-hidden={!open}
      />

      <aside
        className={cn(
          "sidebar-panel fixed inset-y-0 right-0 z-50 flex w-[min(85vw,300px)] flex-col border-l border-[var(--border)] bg-[var(--sidebar)] md:static md:z-auto md:w-64 md:translate-x-0 md:border-l-0 md:border-r",
          open ? "translate-x-0" : "translate-x-full md:translate-x-0"
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-3 safe-pt">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 dark:bg-zinc-100">
              <span className="text-xs font-bold text-white dark:text-zinc-900">M</span>
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">MCP Workspace</p>
              <p className="text-[10px] text-[var(--muted)]">AI + Tools</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--border-subtle)] md:hidden"
            aria-label="بستن"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-2">
          <button
            onClick={handleNew}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-sm font-medium text-white transition active:scale-[0.98] dark:bg-zinc-100 dark:text-zinc-900"
          >
            <Plus className="h-4 w-4" />
            گفتگوی جدید
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-2">
          <p className="mb-1.5 px-2 text-[11px] font-medium text-[var(--muted)]">
            تاریخچه
          </p>
          {(() => {
            const list =
              conversations.length > 0
                ? conversations
                : localConversations.map((c) => ({
                    id: c.id,
                    title: c.title,
                    modelId: c.modelId,
                    totalTokensIn: c.totalTokensIn,
                    totalTokensOut: c.totalTokensOut,
                    lastMessageAt: c.lastMessageAt,
                    _count: { messages: c.messages.length },
                  }));
            return (
              <>
          {loading && list.length === 0 && (
            <p className="px-2 text-xs text-[var(--muted)]">در حال بارگذاری…</p>
          )}
          {!loading && list.length === 0 && (
            <p className="px-2 text-xs text-[var(--muted)]">هنوز گفتگویی نیست</p>
          )}
          <div className="space-y-0.5">
            {list.map((c) => {
              const active = activeConversationId === c.id || storeActiveId === c.id;
              return (
                <div
                  key={c.id}
                  className={cn(
                    "group flex items-center gap-1 rounded-xl px-2 py-2 transition",
                    active
                      ? "bg-[var(--border-subtle)]"
                      : "hover:bg-[var(--border-subtle)]/60"
                  )}
                >
                  <button
                    className="min-w-0 flex-1 text-right"
                    onClick={() => {
                      onSelectConversation?.(c.id);
                      router.push(`/chat?id=${c.id}`);
                      onClose();
                    }}
                  >
                    <p className="truncate text-sm font-medium">
                      {c.title || "بدون عنوان"}
                    </p>
                    <p className="text-[10px] text-[var(--muted)]">
                      {formatDate(c.lastMessageAt)}
                      {c._count?.messages ? ` · ${c._count.messages} پیام` : ""}
                    </p>
                  </button>
                  <button
                    onClick={(e) => handleDelete(e, c.id)}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] opacity-60 transition hover:bg-red-500/10 hover:text-red-500 group-hover:opacity-100"
                    aria-label="حذف"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
              </>
            );
          })()}
        </div>

        <nav className="border-t border-[var(--border)] p-2">
          <div className="grid grid-cols-4 gap-1">
            {navItems.map((item) => {
              const active = pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "flex flex-col items-center gap-0.5 rounded-xl py-2 text-[10px] font-medium transition",
                    active
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "text-[var(--muted)] hover:bg-[var(--border-subtle)]"
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="flex items-center justify-between border-t border-[var(--border)] px-3 py-2 safe-pb">
          <div className="flex gap-1">
            {secondaryItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--border-subtle)]"
                  title={item.label}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              );
            })}
          </div>
          <button
            onClick={toggle}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--border-subtle)]"
            aria-label="تغییر تم"
          >
            {resolved === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </aside>
    </>
  );
}

export function SidebarToggle({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className="hidden h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--border-subtle)] md:flex"
      aria-label={collapsed ? "باز کردن سایدبار" : "بستن سایدبار"}
    >
      {collapsed ? (
        <PanelLeft className="h-4 w-4" />
      ) : (
        <PanelLeftClose className="h-4 w-4" />
      )}
    </button>
  );
}
