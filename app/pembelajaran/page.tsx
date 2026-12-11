"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Award,
  ArrowRight,
  LogOut,
  Video,
  Image as ImageIcon,
  Globe,
  Sparkles,
  Layers,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const BADGE_THEMES: Record<string, string> = {
  blue: "bg-blue-100 text-blue-800 border-blue-200",
  emerald: "bg-emerald-100 text-emerald-800 border-emerald-200",
  purple: "bg-purple-100 text-purple-800 border-purple-200",
  amber: "bg-amber-100 text-amber-800 border-amber-200",
  rose: "bg-rose-100 text-rose-800 border-rose-200",
  cyan: "bg-cyan-100 text-cyan-800 border-cyan-200",
};

export default function PembelajaranSiswaPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [submissionsMap, setSubmissionsMap] = useState<Record<number, any>>({});
  const [filterJenis, setFilterJenis] = useState<string>("Semua");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStudentPortal = async () => {
      const res = await fetch("/api/auth/me");
      const { user } = await res.json();
      if (!user) return router.push("/login");

      const { data: userProfile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!userProfile) return router.push("/login");

      // Jika yang login adalah Guru, arahkan langsung ke Ruang Guru
      if (userProfile.role === "guru") {
        return router.push("/pembelajaran/ruang-guru");
      }

      // Jika yang login adalah Admin, arahkan ke Panel Admin
      if (userProfile.role === "admin") {
        return router.push("/admin");
      }

      setProfile(userProfile);

      const [{ data: allTasks }, { data: mySubs }] = await Promise.all([
        supabase.from("assignments").select("*").order("created_at", { ascending: false }),
        supabase.from("submissions").select("*").eq("student_id", userProfile.id),
      ]);

      // Filter tugas sesuai kelas (rombel) siswa atau tugas program sekolah umum
      const studentRombel = (userProfile.rombel || "").toLowerCase().trim();
      const filteredTasks = (allTasks || []).filter((t) => {
        if (t.tipe_tugas === "program_sekolah") return true;
        if (!t.rombel_target) return true;
        return t.rombel_target.toLowerCase().trim() === studentRombel;
      });

      const subMap: Record<number, any> = {};
      (mySubs || []).forEach((s) => {
        subMap[s.assignment_id] = s;
      });

      setTasks(filteredTasks);
      setSubmissionsMap(subMap);
      setLoading(false);
    };

    loadStudentPortal();
  }, [router]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }); router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-500">
        Memuat Ruang Belajar Siswa...
      </div>
    );
  }

  const programTasks = tasks.filter((t) => t.tipe_tugas === "program_sekolah");
  const mapelTasks = tasks
    .filter((t) => t.tipe_tugas !== "program_sekolah")
    .filter((t) =>
      filterJenis === "Semua"
        ? true
        : (t.jenis_evaluasi || "").toLowerCase().includes(filterJenis.toLowerCase())
    );

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 text-slate-900">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Identitas Siswa */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex flex-wrap justify-between items-center gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700">
                Ruang Belajar Siswa
              </span>
              {profile?.rombel && (
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                  Kelas: {profile.rombel}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">{profile?.full_name}</h1>
            <p className="text-xs text-slate-500 font-mono">NIS: {profile?.nis_nip}</p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 text-red-700 text-sm font-medium hover:bg-red-100"
          >
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </div>

        {/* BAGIAN 1: TUGAS PROGRAM SEKOLAH (LITERASI, KOKURIKULER, PROGRAM UNGGULAN) */}
        {programTasks.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-bold text-slate-900">
                Program Sekolah (Literasi, Kokurikuler & Unggulan)
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              {programTasks.map((t) => {
                const sub = submissionsMap[t.id];
                const badgeStyle =
                  BADGE_THEMES[t.tema_warna || "amber"] || BADGE_THEMES.amber;

                return (
                  <div
                    key={t.id}
                    className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col justify-between space-y-4 shadow-xs"
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between items-center gap-2">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${badgeStyle}`}
                        >
                          {t.sub_program || "Program Sekolah"}
                        </span>
                        {sub ? (
                          <span className="text-[11px] font-bold text-emerald-600 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Selesai
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-400 inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> Belum
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-base text-slate-900">{t.judul}</h3>
                      <p className="text-xs text-slate-500 line-clamp-2">{t.deskripsi}</p>
                    </div>

                    <Link
                      href={`/pembelajaran/tugas/${t.id}`}
                      className="w-full inline-flex items-center justify-center gap-1.5 bg-slate-900 text-white py-2.5 rounded-xl text-xs font-semibold hover:bg-slate-800 transition"
                    >
                      Buka Halaman Program <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* BAGIAN 2: MODUL MATERI BAB/SUB-BAB & EVALUASI MATA PELAJARAN */}
        <section className="space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Modul Materi Bab & Evaluasi Mata Pelajaran ({mapelTasks.length})
              </h2>
            </div>

            {/* Filter Jenis Evaluasi */}
            <div className="flex flex-wrap gap-1.5">
              {["Semua", "Ulangan Harian", "Ulangan Bab", "UTS", "UAS"].map((jenis) => (
                <button
                  key={jenis}
                  onClick={() => setFilterJenis(jenis)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    filterJenis === jenis
                      ? "bg-blue-600 text-white"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {jenis}
                </button>
              ))}
            </div>
          </div>

          {mapelTasks.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center space-y-2">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-800">Belum Ada Modul Materi / Tugas</h3>
              <p className="text-xs text-slate-500">
                Materi pembelajaran, latihan, dan ulangan untuk kelas Anda akan muncul di sini.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {mapelTasks.map((t) => {
                const sub = submissionsMap[t.id];
                const isGraded = sub && sub.nilai !== null && sub.nilai !== undefined;
                const badgeStyle =
                  BADGE_THEMES[t.tema_warna || "blue"] || BADGE_THEMES.blue;

                return (
                  <div
                    key={t.id}
                    className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col justify-between space-y-4 shadow-xs hover:border-blue-300 transition"
                  >
                    <div className="space-y-2.5">
                      {/* Label Bab, Sub-Bab & Mapel */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-md bg-slate-900 text-white">
                          {t.bab || "Bab 1"} {t.sub_bab ? `• ${t.sub_bab}` : ""}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${badgeStyle}`}
                        >
                          {t.mata_pelajaran || "Mapel"}
                        </span>
                      </div>

                      <h3 className="font-bold text-base text-slate-900 leading-snug">
                        {t.judul}
                      </h3>

                      {/* Jenis Evaluasi */}
                      <div className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
                        Evaluasi: {t.jenis_evaluasi || "Latihan / Ulangan Harian"}
                      </div>

                      {/* Indikator Kelengkapan Isi Materi yang Harus Dibuka */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {t.materi_teks && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 inline-flex items-center gap-1">
                            <BookOpen className="w-3 h-3" /> Materi Teks
                          </span>
                        )}
                        {t.video_url && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-red-50 text-red-700 inline-flex items-center gap-1">
                            <Video className="w-3 h-3" /> Video
                          </span>
                        )}
                        {t.materi_gambar_url && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 inline-flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" /> Gambar
                          </span>
                        )}
                        {t.app_embed_url && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-purple-50 text-purple-700 inline-flex items-center gap-1">
                            <Globe className="w-3 h-3" /> Media Interaktif
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Footer Status & Tombol Buka Materi */}
                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        {sub ? (
                          <span className="font-bold text-emerald-600 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" /> Sudah Dikerjakan
                          </span>
                        ) : (
                          <span className="font-semibold text-slate-500 inline-flex items-center gap-1">
                            <Clock className="w-4 h-4" /> Belum Dikerjakan
                          </span>
                        )}

                        {isGraded && (
                          <span className="font-extrabold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                            <Award className="w-3.5 h-3.5" /> Nilai: {sub.nilai}
                          </span>
                        )}
                      </div>

                      <Link
                        href={`/pembelajaran/tugas/${t.id}`}
                        className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-xl text-xs font-semibold hover:bg-blue-700 transition"
                      >
                        <span>
                          {sub
                            ? "Lihat Materi & Hasil Evaluasi"
                            : "Buka Materi Dulu & Kerjakan"}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}