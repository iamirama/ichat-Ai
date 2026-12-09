"use client";

import { FolderOpen, Upload } from "lucide-react";

export default function FilesPage() {
  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-black/[0.04] bg-white/80 px-6 py-5 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-zinc-900">
              فایل‌ها و فضای کار
            </h1>
            <p className="mt-0.5 text-sm text-zinc-500">
              آپلود، ویرایش و مدیریت فایل‌ها (اولویت ۴)
            </p>
          </div>
          <button className="flex items-center gap-2 rounded-xl bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-zinc-800">
            <Upload className="h-4 w-4" />
            آپلود فایل
          </button>
        </div>
      </header>

      <div className="flex flex-1 items-center justify-center p-8">
        <div className="card max-w-md p-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100">
            <FolderOpen className="h-6 w-6 text-zinc-500" />
          </div>
          <h2 className="mb-2 text-lg font-semibold text-zinc-900">
            فضای کار خالی است
          </h2>
          <p className="mb-6 text-sm leading-relaxed text-zinc-500">
            در اولویت ۴: آپلود همه فرمت‌ها، Monaco Editor، پیش‌نمایش PDF و
            ویرایش زنده توسط عامل پیاده‌سازی می‌شود.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <span className="pill">PDF · DOCX · XLSX</span>
            <span className="pill">Monaco</span>
            <span className="pill">Versioning</span>
          </div>
        </div>
      </div>
    </div>
  );
}
