"use client";

import { useState } from "react";
import {
  Server,
  Plus,
  Trash2,
  X,
  Check,
  Power,
  Globe,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore, type McpServer } from "@/lib/store";

export default function McpPage() {
  const { mcpServers, addMcpServer, removeMcpServer, toggleMcpServer, updateMcpServer } =
    useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [transport, setTransport] = useState<"http" | "sse" | "stdio">("http");
  const [url, setUrl] = useState("");
  const [command, setCommand] = useState("");
  const [args, setArgs] = useState("");
  const [headers, setHeaders] = useState("");

  const resetForm = () => {
    setName("");
    setTransport("http");
    setUrl("");
    setCommand("");
    setArgs("");
    setHeaders("");
    setEditingId(null);
    setShowForm(false);
  };

  const openEdit = (s: McpServer) => {
    setEditingId(s.id);
    setName(s.name);
    setTransport(s.transport);
    setUrl(s.url || "");
    setCommand(s.command || "");
    setArgs(s.args || "");
    setHeaders(s.headers || "");
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if ((transport === "http" || transport === "sse") && !url.trim()) return;
    if (transport === "stdio" && !command.trim()) return;

    const payload = {
      name: name.trim(),
      transport,
      url: url.trim() || undefined,
      command: command.trim() || undefined,
      args: args.trim() || undefined,
      headers: headers.trim() || undefined,
      enabled: true,
    };

    if (editingId) {
      updateMcpServer(editingId, payload);
    } else {
      addMcpServer(payload);
    }
    resetForm();
  };

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--header)] px-4 py-4 backdrop-blur-md md:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-base font-semibold md:text-lg">سرورهای MCP</h1>
            <p className="mt-0.5 text-xs text-[var(--muted)] md:text-sm">
              مدیریت اتصالات MCP · {mcpServers.length} سرور
            </p>
          </div>
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition active:scale-95 dark:bg-zinc-100 dark:text-zinc-900"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">افزودن سرور</span>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        {/* Add / Edit form */}
        {showForm && (
          <div className="card mb-4 p-4 md:p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                {editingId ? "ویرایش سرور" : "سرور جدید"}
              </h2>
              <button
                onClick={resetForm}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--border-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                  نام
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثلاً filesystem یا github"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-zinc-300 dark:focus:ring-zinc-600"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                  نوع اتصال
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["http", "HTTP"],
                      ["sse", "SSE"],
                      ["stdio", "STDIO"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTransport(val)}
                      className={cn(
                        "rounded-xl py-2 text-xs font-medium transition",
                        transport === val
                          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                          : "bg-[var(--border-subtle)] text-[var(--muted)]"
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {(transport === "http" || transport === "sse") && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                      URL
                    </label>
                    <input
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://mcp.example.com/sse"
                      dir="ltr"
                      className="ltr-iso w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 font-mono text-sm outline-none focus:ring-2 focus:ring-zinc-300"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                      Headers (JSON اختیاری)
                    </label>
                    <input
                      value={headers}
                      onChange={(e) => setHeaders(e.target.value)}
                      placeholder='{"Authorization":"Bearer ..."}'
                      dir="ltr"
                      className="ltr-iso w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 font-mono text-xs outline-none focus:ring-2 focus:ring-zinc-300"
                    />
                  </div>
                </>
              )}

              {transport === "stdio" && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                      Command
                    </label>
                    <input
                      value={command}
                      onChange={(e) => setCommand(e.target.value)}
                      placeholder="npx"
                      dir="ltr"
                      className="ltr-iso w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 font-mono text-sm outline-none focus:ring-2 focus:ring-zinc-300"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                      Args
                    </label>
                    <input
                      value={args}
                      onChange={(e) => setArgs(e.target.value)}
                      placeholder="-y @modelcontextprotocol/server-filesystem /tmp"
                      dir="ltr"
                      className="ltr-iso w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 font-mono text-xs outline-none focus:ring-2 focus:ring-zinc-300"
                    />
                  </div>
                </>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
                >
                  <Check className="h-4 w-4" />
                  {editingId ? "ذخیره" : "افزودن"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Server list */}
        {mcpServers.length === 0 && !showForm ? (
          <div className="flex flex-1 items-center justify-center py-12">
            <div className="card max-w-md p-6 text-center md:p-8">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--border-subtle)]">
                <Server className="h-5 w-5 text-[var(--muted)]" />
              </div>
              <h2 className="mb-1 text-base font-semibold">هنوز سروری نیست</h2>
              <p className="mb-4 text-xs leading-relaxed text-[var(--muted)]">
                سرور MCP را با HTTP، SSE یا STDIO اضافه کنید.
              </p>
              <button
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                <Plus className="h-4 w-4" />
                افزودن سرور
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {mcpServers.map((s) => (
              <div
                key={s.id}
                className="card flex items-start gap-3 p-3 md:p-4"
              >
                <div
                  className={cn(
                    "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                    s.enabled
                      ? "bg-emerald-500/15 text-emerald-600"
                      : "bg-[var(--border-subtle)] text-[var(--muted)]"
                  )}
                >
                  {s.transport === "stdio" ? (
                    <Terminal className="h-4 w-4" />
                  ) : (
                    <Globe className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold">{s.name}</p>
                    <span className="pill text-[10px] uppercase">{s.transport}</span>
                    {!s.enabled && (
                      <span className="text-[10px] text-[var(--muted)]">غیرفعال</span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--muted)] ltr-iso" dir="ltr">
                    {s.transport === "stdio"
                      ? `${s.command || ""} ${s.args || ""}`.trim()
                      : s.url}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => toggleMcpServer(s.id)}
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-lg",
                      s.enabled
                        ? "text-emerald-600 hover:bg-emerald-500/10"
                        : "text-[var(--muted)] hover:bg-[var(--border-subtle)]"
                    )}
                    title={s.enabled ? "غیرفعال" : "فعال"}
                  >
                    <Power className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => openEdit(s)}
                    className="rounded-lg px-2 text-[11px] text-[var(--muted)] hover:bg-[var(--border-subtle)]"
                  >
                    ویرایش
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`حذف «${s.name}»؟`)) removeMcpServer(s.id);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-red-500/10 hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
