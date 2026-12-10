"use client";

import { useRef, useState } from "react";
import {
  FolderOpen,
  Upload,
  Trash2,
  FileText,
  Image as ImageIcon,
  File,
  Download,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/store";

function formatSize(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function fileIcon(mime: string) {
  if (mime.startsWith("image/")) return ImageIcon;
  if (mime.startsWith("text/") || mime.includes("json") || mime.includes("javascript"))
    return FileText;
  return File;
}

const MAX_SIZE = 5 * 1024 * 1024; // 5MB for free plan / localStorage

export default function FilesPage() {
  const { files, addFile, removeFile } = useAppStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const processFiles = async (fileList: FileList | File[]) => {
    setError(null);
    setUploading(true);
    const list = Array.from(fileList);
    for (const file of list) {
      if (file.size > MAX_SIZE) {
        setError(`«${file.name}» بزرگ‌تر از ۵ مگابایت است`);
        continue;
      }
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        addFile({
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          dataUrl,
        });
      } catch {
        setError(`خطا در خواندن «${file.name}»`);
      }
    }
    setUploading(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) {
      processFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--header)] px-4 py-4 backdrop-blur-md md:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-base font-semibold md:text-lg">فایل‌ها و فضای کار</h1>
            <p className="mt-0.5 text-xs text-[var(--muted)] md:text-sm">
              {files.length} فایل · حداکثر ۵MB برای هر فایل
            </p>
          </div>
          <button
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition active:scale-95 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            <Upload className="h-4 w-4" />
            <span className="hidden sm:inline">آپلود فایل</span>
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) processFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        {/* Drop zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "card mb-4 flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed p-8 transition",
            dragging
              ? "border-orange-400 bg-orange-500/5"
              : "border-[var(--border)] hover:border-zinc-400"
          )}
        >
          <Upload className="h-7 w-7 text-[var(--muted)]" />
          <p className="text-sm font-medium">کشیدن و رها کردن یا کلیک برای انتخاب</p>
          <p className="text-xs text-[var(--muted)]">
            PDF، Office، تصویر، کد، ZIP و …
          </p>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        {files.length === 0 ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--border-subtle)]">
              <FolderOpen className="h-5 w-5 text-[var(--muted)]" />
            </div>
            <p className="text-sm text-[var(--muted)]">هنوز فایلی آپلود نشده</p>
          </div>
        ) : (
          <div className="space-y-2">
            {files.map((f) => {
              const Icon = fileIcon(f.mimeType);
              return (
                <div
                  key={f.id}
                  className="card flex items-center gap-3 p-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--border-subtle)]">
                    {f.mimeType.startsWith("image/") && f.dataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={f.dataUrl}
                        alt=""
                        className="h-10 w-10 rounded-xl object-cover"
                      />
                    ) : (
                      <Icon className="h-4 w-4 text-[var(--muted)]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{f.name}</p>
                    <p className="text-[11px] text-[var(--muted)]">
                      {formatSize(f.size)} · {f.mimeType || "unknown"}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    {f.dataUrl && (
                      <a
                        href={f.dataUrl}
                        download={f.name}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--border-subtle)]"
                        title="دانلود"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    )}
                    <button
                      onClick={() => removeFile(f.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-red-500/10 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
