"use client";

import { useEffect, useState, useMemo } from "react";
import { Search, RefreshCw, Check, Zap, Image as ImageIcon, Wrench, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/store";

type OpenRouterModel = {
  id: string;
  name: string;
  description?: string;
  context_length?: number;
  pricing?: {
    prompt?: string;
    completion?: string;
  };
  architecture?: {
    modality?: string;
    input_modalities?: string[];
    output_modalities?: string[];
  };
  top_provider?: {
    is_moderated?: boolean;
  };
  supported_parameters?: string[];
};

function isFreeModel(model: OpenRouterModel): boolean {
  const prompt = parseFloat(model.pricing?.prompt ?? "1");
  const completion = parseFloat(model.pricing?.completion ?? "1");
  return prompt === 0 && completion === 0;
}

function formatContext(len?: number) {
  if (!len) return "—";
  if (len >= 1_000_000) return `${(len / 1_000_000).toFixed(1)}M`;
  if (len >= 1000) return `${Math.round(len / 1000)}K`;
  return String(len);
}

export default function ModelsPage() {
  const [models, setModels] = useState<OpenRouterModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showOnlyFree, setShowOnlyFree] = useState(true);
  const { selectedModelId, setSelectedModel } = useAppStore();
  const [lastFetched, setLastFetched] = useState<Date | null>(null);

  const fetchModels = async () => {
    setLoading(true);
    setError(null);
    try {
      // Public catalog — no API key required
      const res = await fetch("https://openrouter.ai/api/v1/models", {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setModels(data.data ?? []);
      setLastFetched(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در دریافت کاتالوگ");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();
  }, []);

  const filtered = useMemo(() => {
    let list = models;
    if (showOnlyFree) {
      list = list.filter(isFreeModel);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (m) =>
          m.id.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          (m.description ?? "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [models, search, showOnlyFree]);

  const freeCount = models.filter(isFreeModel).length;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <header className="border-b border-black/[0.04] bg-white/80 px-6 py-5 backdrop-blur-md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-semibold text-zinc-900">
              کشف مدل‌های رایگان
            </h1>
            <p className="mt-0.5 text-sm text-zinc-500">
              کاتالوگ عمومی OpenRouter — بدون نیاز به API key
            </p>
          </div>
          <div className="flex items-center gap-2">
            {lastFetched && (
              <span className="text-xs text-zinc-400">
                آخرین بروزرسانی: {lastFetched.toLocaleTimeString("fa-IR")}
              </span>
            )}
            <button
              onClick={fetchModels}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
              بروزرسانی
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی مدل، ارائه‌دهنده یا توضیحات..."
              className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pr-10 pl-4 text-sm outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100"
              dir="auto"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowOnlyFree(true)}
              className={cn(
                "rounded-xl px-3.5 py-2 text-sm font-medium transition",
                showOnlyFree
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              )}
            >
              فقط رایگان ({freeCount})
            </button>
            <button
              onClick={() => setShowOnlyFree(false)}
              className={cn(
                "rounded-xl px-3.5 py-2 text-sm font-medium transition",
                !showOnlyFree
                  ? "bg-zinc-900 text-white"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              )}
            >
              همه ({models.length})
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        {error && (
          <div className="card mb-4 flex items-start gap-3 border border-red-100 bg-red-50/50 p-4 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-medium">خطا در دریافت کاتالوگ</p>
              <p className="mt-1 text-red-600/80">{error}</p>
            </div>
          </div>
        )}

        {loading && models.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card h-48 animate-pulse bg-zinc-100/80" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((model) => {
              const free = isFreeModel(model);
              const hasTools =
                model.supported_parameters?.includes("tools") ||
                model.supported_parameters?.includes("tool_choice");
              const modalities = model.architecture?.input_modalities ?? [];
              const hasImage = modalities.includes("image");
              const isDefault = selectedModelId === model.id;

              return (
                <div
                  key={model.id}
                  className={cn(
                    "card group relative flex flex-col p-5 transition hover:shadow-md",
                    isDefault && "ring-2 ring-emerald-400"
                  )}
                >
                  {/* Free badge */}
                  {free && (
                    <span className="pill-green absolute left-4 top-4 text-[11px]">
                      رایگان
                    </span>
                  )}

                  <div className="mb-3 pr-16">
                    <h3 className="text-sm font-semibold leading-snug text-zinc-900">
                      {model.name}
                    </h3>
                    <p className="mt-1 truncate font-mono text-[11px] text-zinc-400 ltr-iso" dir="ltr">
                      {model.id}
                    </p>
                  </div>

                  {model.description && (
                    <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                      {model.description}
                    </p>
                  )}

                  {/* Meta */}
                  <div className="mt-auto flex flex-wrap gap-1.5">
                    <span className="pill text-[11px]">
                      <Zap className="h-3 w-3" />
                      {formatContext(model.context_length)}
                    </span>
                    {hasTools && (
                      <span className="pill text-[11px]">
                        <Wrench className="h-3 w-3" />
                        Tools
                      </span>
                    )}
                    {hasImage && (
                      <span className="pill text-[11px]">
                        <ImageIcon className="h-3 w-3" />
                        Vision
                      </span>
                    )}
                    {!free && (
                      <span className="pill text-[11px] text-amber-700">
                        پولی
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-4 flex gap-2 border-t border-zinc-100 pt-3">
                    <button
                      onClick={() => setSelectedModel(model.id, model.name)}
                      className={cn(
                        "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition",
                        isDefault
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                      )}
                    >
                      {isDefault ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          پیش‌فرض
                        </>
                      ) : (
                        "انتخاب به عنوان پیش‌فرض"
                      )}
                    </button>
                  </div>

                  {/* Important note for free models */}
                  {free && (
                    <p className="mt-2 text-[10px] leading-snug text-zinc-400">
                      مدل رایگان در کاتالوگ شناسایی شد. برای inference ممکن است
                      نیاز به کلید API یا محدودیت rate داشته باشد.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="card mx-auto max-w-md p-8 text-center">
            <p className="text-sm text-zinc-500">مدلی یافت نشد</p>
          </div>
        )}
      </div>
    </div>
  );
}
