"use client";

import { Server, Plus } from "lucide-react";

export default function McpPage() {
  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-black/[0.04] bg-white/80 px-6 py-5 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-zinc-900">سرورهای MCP</h1>
            <p className="mt-0.5 text-sm text-zinc-500">
              مدیریت اتصالات MCP (اولویت بالا — در حال پیاده‌سازی)
            </p>
          </div>
          <button className="flex items-center gap-2 rounded-xl bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-zinc-800">
            <Plus className="h-4 w-4" />
            افزودن سرور
          </button>
        </div>
      </header>

      <div className="flex flex-1 items-center justify-center p-8">
        <div className="card max-w-md p-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100">
            <Server className="h-6 w-6 text-zinc-500" />
          </div>
          <h2 className="mb-2 text-lg font-semibold text-zinc-900">
            هنوز سروری اضافه نشده
          </h2>
          <p className="mb-6 text-sm leading-relaxed text-zinc-500">
            در اولویت ۳ کامل پشتیبانی از Streamable HTTP، SSE و STDIO از طریق
            MCP Gateway پیاده‌سازی خواهد شد.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <span className="pill">Streamable HTTP</span>
            <span className="pill">SSE</span>
            <span className="pill">STDIO Gateway</span>
          </div>
        </div>
      </div>
    </div>
  );
}
