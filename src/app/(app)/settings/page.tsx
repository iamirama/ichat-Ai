"use client";

import { Settings, Globe, Shield, Database } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-black/[0.04] bg-white/80 px-6 py-5 backdrop-blur-md">
        <h1 className="text-lg font-semibold text-zinc-900">تنظیمات</h1>
        <p className="mt-0.5 text-sm text-zinc-500">پیکربندی عمومی برنامه</p>
      </header>

      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="card p-5">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100">
                <Globe className="h-5 w-5 text-zinc-600" />
              </div>
              <div>
                <h3 className="font-medium text-zinc-900">زبان و جهت</h3>
                <p className="mt-1 text-sm text-zinc-500">
                  پشتیبانی کامل از فارسی (RTL) و انگلیسی (LTR) با تشخیص خودکار
                  جهت هر پیام. کد و JSON همیشه LTR باقی می‌مانند.
                </p>
              </div>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100">
                <Shield className="h-5 w-5 text-zinc-600" />
              </div>
              <div>
                <h3 className="font-medium text-zinc-900">امنیت</h3>
                <p className="mt-1 text-sm text-zinc-500">
                  کلیدهای API رمزنگاری‌شده، ایزوله‌سازی داده‌های کاربر، اعتبارسنجی
                  MCP و محدودیت اندازه فایل در اولویت ۵ تکمیل می‌شود.
                </p>
              </div>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100">
                <Database className="h-5 w-5 text-zinc-600" />
              </div>
              <div>
                <h3 className="font-medium text-zinc-900">پایگاه داده و ذخیره‌سازی</h3>
                <p className="mt-1 text-sm text-zinc-500">
                  Supabase PostgreSQL + Storage برای مکالمات و فایل‌ها.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
