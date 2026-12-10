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
  Loader2,
  Plug,
  Unplug,
  Wrench,
  Play,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore, type McpServer } from "@/lib/store";

export default function McpPage() {
  const {
    mcpServers,
    addMcpServer,
    removeMcpServer,
    toggleMcpServer,
    updateMcpServer,
    setServerDiscovery,
  } = useAppStore();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [callingTool, setCallingTool] = useState<string | null>(null);
  const [toolArgs, setToolArgs] = useState<Record<string, string>>({});
  const [toolResult, setToolResult] = useState<Record<string, string>>({});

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

  /** Real MCP connect via API + official SDK */
  const handleConnect = async (s: McpServer) => {
    setConnectingId(s.id);
    setToolResult((prev) => {
      const next = { ...prev };
      delete next[s.id];
      return next;
    });
    try {
      const res = await fetch("/api/mcp/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transport: s.transport,
          url: s.url,
          headers: s.headers,
          command: s.command,
          args: s.args,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setServerDiscovery(s.id, {
          connected: false,
          lastError: data.error || `HTTP ${res.status}`,
          tools: [],
        });
        setExpandedId(s.id);
        return;
      }
      setServerDiscovery(s.id, {
        connected: true,
        lastError: undefined,
        transportUsed: data.transportUsed,
        tools: data.tools || [],
        resources: data.resources || [],
        prompts: data.prompts || [],
      });
      setExpandedId(s.id);
    } catch (e) {
      setServerDiscovery(s.id, {
        connected: false,
        lastError: e instanceof Error ? e.message : "خطای شبکه",
        tools: [],
      });
      setExpandedId(s.id);
    } finally {
      setConnectingId(null);
    }
  };

  const handleDisconnect = (s: McpServer) => {
    setServerDiscovery(s.id, {
      connected: false,
      lastError: undefined,
      tools: [],
      resources: [],
      prompts: [],
    });
  };

  const handleCallTool = async (s: McpServer, toolName: string) => {
    const key = `${s.id}:${toolName}`;
    setCallingTool(key);
    try {
      let parsedArgs: Record<string, unknown> = {};
      const raw = toolArgs[key] || "{}";
      try {
        parsedArgs = JSON.parse(raw);
      } catch {
        setToolResult((p) => ({
          ...p,
          [key]: "خطا: آرگومان‌ها باید JSON معتبر باشند",
        }));
        return;
      }
      const res = await fetch("/api/mcp/call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transport: s.transportUsed || s.transport,
          url: s.url,
          headers: s.headers,
          toolName,
          arguments: parsedArgs,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setToolResult((p) => ({
          ...p,
          [key]: data.error || `HTTP ${res.status}`,
        }));
        return;
      }
      setToolResult((p) => ({
        ...p,
        [key]: JSON.stringify(data.content, null, 2),
      }));
    } catch (e) {
      setToolResult((p) => ({
        ...p,
        [key]: e instanceof Error ? e.message : "خطا",
      }));
    } finally {
      setCallingTool(null);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--header)] px-4 py-4 backdrop-blur-md md:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-base font-semibold md:text-lg">سرورهای MCP</h1>
            <p className="mt-0.5 text-xs text-[var(--muted)] md:text-sm">
              اتصال واقعی با SDK رسمی · {mcpServers.length} سرور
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
                  placeholder="مثلاً my-mcp"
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
                {transport === "stdio" && (
                  <p className="mt-1.5 text-[11px] text-amber-600">
                    STDIO روی Vercel کار نمی‌کند. برای production از HTTP/SSE استفاده کنید.
                  </p>
                )}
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
                      placeholder="https://mcp.example.com/mcp"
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
                      className="ltr-iso w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 font-mono text-sm outline-none"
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
                      className="ltr-iso w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 font-mono text-xs outline-none"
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

        {mcpServers.length === 0 && !showForm ? (
          <div className="flex justify-center py-12">
            <div className="card max-w-md p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--border-subtle)]">
                <Server className="h-5 w-5 text-[var(--muted)]" />
              </div>
              <h2 className="mb-1 text-base font-semibold">هنوز سروری نیست</h2>
              <p className="mb-4 text-xs text-[var(--muted)]">
                یک سرور MCP با آدرس HTTP/SSE اضافه کنید، سپس روی «اتصال» بزنید.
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
          <div className="space-y-3">
            {mcpServers.map((s) => {
              const isConnecting = connectingId === s.id;
              const isExpanded = expandedId === s.id;
              return (
                <div key={s.id} className="card overflow-hidden">
                  <div className="flex items-start gap-3 p-3 md:p-4">
                    <div
                      className={cn(
                        "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                        s.connected
                          ? "bg-emerald-500/15 text-emerald-600"
                          : s.enabled
                            ? "bg-[var(--border-subtle)] text-[var(--muted)]"
                            : "bg-[var(--border-subtle)] text-[var(--muted)] opacity-50"
                      )}
                    >
                      {s.transport === "stdio" ? (
                        <Terminal className="h-4 w-4" />
                      ) : (
                        <Globe className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold">{s.name}</p>
                        <span className="pill text-[10px] uppercase">
                          {s.transportUsed || s.transport}
                        </span>
                        {s.connected ? (
                          <span className="pill-green text-[10px]">متصل</span>
                        ) : (
                          <span className="text-[10px] text-[var(--muted)]">قطع</span>
                        )}
                      </div>
                      <p
                        className="mt-0.5 truncate font-mono text-[11px] text-[var(--muted)] ltr-iso"
                        dir="ltr"
                      >
                        {s.transport === "stdio"
                          ? `${s.command || ""} ${s.args || ""}`.trim()
                          : s.url}
                      </p>
                      {s.lastError && (
                        <p className="mt-1 flex items-start gap-1 text-[11px] text-red-500">
                          <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
                          {s.lastError}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-1 border-t border-[var(--border)] px-3 py-2">
                    {s.connected ? (
                      <button
                        onClick={() => handleDisconnect(s)}
                        className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-500/10"
                      >
                        <Unplug className="h-3.5 w-3.5" />
                        قطع اتصال
                      </button>
                    ) : (
                      <button
                        onClick={() => handleConnect(s)}
                        disabled={isConnecting || s.transport === "stdio"}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                      >
                        {isConnecting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Plug className="h-3.5 w-3.5" />
                        )}
                        {isConnecting ? "در حال اتصال…" : "اتصال"}
                      </button>
                    )}
                    <button
                      onClick={() =>
                        setExpandedId(isExpanded ? null : s.id)
                      }
                      className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-[var(--muted)] hover:bg-[var(--border-subtle)]"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      ابزارها ({s.tools?.length ?? 0})
                      {isExpanded ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </button>
                    <button
                      onClick={() => toggleMcpServer(s.id)}
                      className="rounded-lg px-2 py-1.5 text-xs text-[var(--muted)] hover:bg-[var(--border-subtle)]"
                    >
                      <Power className="inline h-3.5 w-3.5" />{" "}
                      {s.enabled ? "فعال" : "غیرفعال"}
                    </button>
                    <button
                      onClick={() => openEdit(s)}
                      className="rounded-lg px-2 py-1.5 text-xs text-[var(--muted)] hover:bg-[var(--border-subtle)]"
                    >
                      ویرایش
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`حذف «${s.name}»؟`)) removeMcpServer(s.id);
                      }}
                      className="mr-auto rounded-lg p-1.5 text-[var(--muted)] hover:bg-red-500/10 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Tools panel */}
                  {isExpanded && (
                    <div className="border-t border-[var(--border)] bg-[var(--border-subtle)]/40 px-3 py-3">
                      {!s.connected && !s.tools?.length && (
                        <p className="text-xs text-[var(--muted)]">
                          ابتدا روی «اتصال» بزنید تا ابزارها کشف شوند.
                        </p>
                      )}
                      {s.connected && (!s.tools || s.tools.length === 0) && (
                        <p className="text-xs text-[var(--muted)]">
                          این سرور ابزاری اعلام نکرد.
                        </p>
                      )}
                      <div className="space-y-3">
                        {(s.tools || []).map((tool) => {
                          const key = `${s.id}:${tool.name}`;
                          return (
                            <div
                              key={tool.name}
                              className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3"
                            >
                              <div className="mb-1 flex items-center gap-2">
                                <Wrench className="h-3.5 w-3.5 text-orange-500" />
                                <span className="font-mono text-xs font-semibold ltr-iso" dir="ltr">
                                  {tool.name}
                                </span>
                              </div>
                              {tool.description && (
                                <p className="mb-2 text-[11px] text-[var(--muted)]">
                                  {tool.description}
                                </p>
                              )}
                              <label className="mb-1 block text-[10px] text-[var(--muted)]">
                                arguments (JSON)
                              </label>
                              <textarea
                                value={toolArgs[key] ?? "{}"}
                                onChange={(e) =>
                                  setToolArgs((p) => ({
                                    ...p,
                                    [key]: e.target.value,
                                  }))
                                }
                                rows={2}
                                dir="ltr"
                                className="ltr-iso mb-2 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 font-mono text-[11px] outline-none"
                              />
                              <button
                                onClick={() => handleCallTool(s, tool.name)}
                                disabled={callingTool === key}
                                className="flex items-center gap-1.5 rounded-lg bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
                              >
                                {callingTool === key ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Play className="h-3 w-3" />
                                )}
                                اجرای ابزار
                              </button>
                              {toolResult[key] && (
                                <pre
                                  className="mt-2 max-h-40 overflow-auto rounded-lg bg-black/80 p-2 font-mono text-[10px] text-emerald-300 ltr-iso"
                                  dir="ltr"
                                >
                                  {toolResult[key]}
                                </pre>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      {(s.resources?.length ?? 0) > 0 && (
                        <div className="mt-3">
                          <p className="mb-1 text-[11px] font-medium text-[var(--muted)]">
                            Resources
                          </p>
                          <ul className="space-y-1">
                            {s.resources!.map((r) => (
                              <li
                                key={r.uri}
                                className="truncate font-mono text-[10px] text-[var(--muted)] ltr-iso"
                                dir="ltr"
                              >
                                {r.name || r.uri}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
