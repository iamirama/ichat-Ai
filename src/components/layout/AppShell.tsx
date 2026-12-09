"use client";

import { useState, useCallback } from "react";
import { Menu } from "lucide-react";
import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const open = useCallback(() => setSidebarOpen(true), []);
  const close = useCallback(() => setSidebarOpen(false), []);

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[var(--background)]">
      <Sidebar open={sidebarOpen} onClose={close} />

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Mobile top bar with menu */}
        <div className="flex items-center gap-2 border-b border-[var(--border)] bg-[var(--header)] px-3 py-2 backdrop-blur-md md:hidden safe-pt">
          <button
            onClick={open}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--foreground)] hover:bg-[var(--border-subtle)]"
            aria-label="منو"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold">MCP Workspace</span>
        </div>

        <main className="relative flex flex-1 flex-col overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
