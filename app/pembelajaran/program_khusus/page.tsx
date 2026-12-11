import React from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";

export default function ProgramKhususPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-6 text-slate-900">
      <Link
        href="/pembelajaran"
        className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Pembelajaran
      </Link>

      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <BookOpen className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Program Khusus Pembelajaran
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Halaman informasi dan materi program khusus sekolah bagi peserta didik.
        </p>
      </div>
    </div>
  );
}