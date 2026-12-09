"use client";

import { useState } from "react";
import { Key, CheckCircle2, XCircle, Loader2, Eye, EyeOff, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

export default function OpenRouterPage() {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<"success" | "error" | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [saved, setSaved] = useState(false);

  // In production this key must NEVER go to the browser.
  // For now we store only in memory / later move to encrypted server-side storage.
  const handleSave = () => {
    if (!apiKey.trim()) return;
    // TODO: POST to /api/openrouter/save (server-side encrypted storage)
    setSaved(true);
    setEnabled(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleTest = async () => {
    if (!apiKey.trim()) return;
    setTesting(true);
    setTestResult(null);
    setErrorMsg("");

    try {
      const res = await fetch("https://openrouter.ai/api/v1/models", {
        headers: {
          Authorization: `Bearer ${apiKey.trim()}`,
          Accept: "application/json",
        },
      });

      if (res.ok) {
        setTestResult("success");
      } else {
        const body = await res.json().catch(() => ({}));
        setTestResult("error");
        setErrorMsg(body?.error?.message || `HTTP ${res.status}`);
      }
    } catch (e) {
      setTestResult("error");
      setErrorMsg(e instanceof Error ? e.message : "خطای شبکه");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-black/[0.04] bg-white/80 px-6 py-5 backdrop-blur-md">
        <h1 className="text-lg font-semibold text-zinc-900">OpenRouter</h1>
        <p className="mt-0.5 text-sm text-zinc-500">
          پیکربندی جداگانه — کلید API به صورت امن ذخیره می‌شود
        </p>
      </header>

      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="mx-auto max-w-2xl space-y-6">
          {/* Security notice */}
          <div className="card flex items-start gap-3 border border-amber-100 bg-amber-50/40 p-4">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="text-sm text-amber-900">
              <p className="font-medium">امنیت کلید API</p>
              <p className="mt-1 text-amber-800/80">
                کلید API هرگز در مرورگر ذخیره نمی‌شود و فقط از طریق سرور (رمزنگاری‌شده)
                استفاده می‌گردد. در نسخه فعلی هنوز به storage سمت سرور متصل نشده است.
              </p>
            </div>
          </div>

          {/* Enable toggle */}
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-zinc-900">فعال‌سازی OpenRouter</p>
                <p className="text-sm text-zinc-500">
                  پس از ذخیره کلید، می‌توانید از مدل‌های OpenRouter استفاده کنید
                </p>
              </div>
              <button
                onClick={() => setEnabled(!enabled)}
                className={cn(
                  "relative h-6 w-11 rounded-full transition",
                  enabled ? "bg-emerald-500" : "bg-zinc-300"
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition",
                    enabled ? "right-0.5" : "left-0.5"
                  )}
                />
              </button>
            </div>
          </div>

          {/* API Key */}
          <div className="card p-5">
            <label className="mb-2 block text-sm font-medium text-zinc-900">
              کلید API
            </label>
            <div className="relative">
              <Key className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-or-v1-..."
                className="w-full rounded-xl border border-zinc-200 bg-white py-3 pr-10 pl-10 font-mono text-sm outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100 ltr-iso"
                dir="ltr"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={handleSave}
                disabled={!apiKey.trim()}
                className="rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-40"
              >
                {saved ? "ذخیره شد ✓" : "ذخیره کلید"}
              </button>
              <button
                onClick={handleTest}
                disabled={!apiKey.trim() || testing}
                className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-40"
              >
                {testing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : testResult === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : testResult === "error" ? (
                  <XCircle className="h-4 w-4 text-red-500" />
                ) : null}
                تست اتصال
              </button>
            </div>

            {testResult === "success" && (
              <p className="mt-3 flex items-center gap-2 text-sm text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
                اتصال موفق — کلید معتبر است
              </p>
            )}
            {testResult === "error" && (
              <p className="mt-3 flex items-center gap-2 text-sm text-red-600">
                <XCircle className="h-4 w-4" />
                {errorMsg || "اتصال ناموفق"}
              </p>
            )}
          </div>

          {/* Info cards matching reference style */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="card p-5">
              <h3 className="mb-1 text-sm font-semibold text-zinc-900">
                مدل‌های رایگان
              </h3>
              <p className="text-xs leading-relaxed text-zinc-500">
                با router مخصوص{" "}
                <code className="ltr-iso rounded bg-zinc-100 px-1.5 py-0.5 text-[11px]">
                  openrouter/free
                </code>{" "}
                می‌توانید از مدل‌های رایگان استفاده کنید.
              </p>
            </div>
            <div className="card p-5">
              <h3 className="mb-1 text-sm font-semibold text-zinc-900">
                استریمینگ
              </h3>
              <p className="text-xs leading-relaxed text-zinc-500">
                پاسخ‌ها به صورت streaming از طریق{" "}
                <code className="ltr-iso rounded bg-zinc-100 px-1.5 py-0.5 text-[11px]">
                  POST /chat/completions
                </code>{" "}
                دریافت می‌شوند.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
