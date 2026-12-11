"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Send,
  ExternalLink,
  Award,
  Calendar,
  BookOpen,
  Share2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const THEME_CONFIG: Record<
  string,
  {
    name: string;
    bgPage: string;
    headerGradient: string;
    badge: string;
    button: string;
    borderAccent: string;
    softBox: string;
  }
> = {
  blue: {
    name: "Biru Akademik",
    bgPage: "bg-blue-50/40",
    headerGradient: "from-blue-600 to-indigo-700",
    badge: "bg-blue-100 text-blue-800",
    button: "bg-blue-600 hover:bg-blue-700",
    borderAccent: "border-blue-200",
    softBox: "bg-blue-50/70 border-blue-100",
  },
  emerald: {
    name: "Hijau Zamrud",
    bgPage: "bg-emerald-50/40",
    headerGradient: "from-emerald-600 to-teal-700",
    badge: "bg-emerald-100 text-emerald-800",
    button: "bg-emerald-600 hover:bg-emerald-700",
    borderAccent: "border-emerald-200",
    softBox: "bg-emerald-50/70 border-emerald-100",
  },
  purple: {
    name: "Ungu Kreatif",
    bgPage: "bg-purple-50/40",
    headerGradient: "from-purple-600 to-fuchsia-700",
    badge: "bg-purple-100 text-purple-800",
    button: "bg-purple-600 hover:bg-purple-700",
    borderAccent: "border-purple-200",
    softBox: "bg-purple-50/70 border-purple-100",
  },
  amber: {
    name: "Oranye Hangat",
    bgPage: "bg-amber-50/40",
    headerGradient: "from-amber-500 to-orange-600",
    badge: "bg-amber-100 text-amber-800",
    button: "bg-amber-600 hover:bg-amber-700",
    borderAccent: "border-amber-200",
    softBox: "bg-amber-50/70 border-amber-100",
  },
  rose: {
    name: "Merah Mawar",
    bgPage: "bg-rose-50/40",
    headerGradient: "from-rose-600 to-pink-700",
    badge: "bg-rose-100 text-rose-800",
    button: "bg-rose-600 hover:bg-rose-700",
    borderAccent: "border-rose-200",
    softBox: "bg-rose-50/70 border-rose-100",
  },
  cyan: {
    name: "Toska Segar",
    bgPage: "bg-cyan-50/40",
    headerGradient: "from-cyan-600 to-sky-700",
    badge: "bg-cyan-100 text-cyan-800",
    button: "bg-cyan-600 hover:bg-cyan-700",
    borderAccent: "border-cyan-200",
    softBox: "bg-cyan-50/70 border-cyan-100",
  },
};

function DetailTugasContent() {
  const params = useParams();
  const router = useRouter();
  const taskId = params?.id;

  const [profile, setProfile] = useState<any>(null);
  const [task, setTask] = useState<any>(null);
  const [submission, setSubmission] = useState<any>(null);
  const [teks, setTeks] = useState("");
  const [tautan, setTautan] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDetail = async () => {
      const res = await fetch("/api/auth/me");
      const { user } = await res.json();
      if (!user) return router.push("/login");

      const [{ data: userProfile }, { data: taskData }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("assignments").select("*").eq("id", taskId).single(),
      ]);

      if (!taskData) {
        alert("Halaman tugas tidak ditemukan.");
        return router.push("/pembelajaran");
      }

      setProfile(userProfile);
      setTask(taskData);

      if (userProfile?.role === "siswa") {
        const { data: subData } = await supabase
          .from("submissions")
          .select("*")
          .eq("assignment_id", taskData.id)
          .eq("student_id", userProfile.id)
          .maybeSingle();

        if (subData) {
          setSubmission(subData);
          setTeks(subData.jawaban_teks || "");
          setTautan(subData.tautan_eksternal || "");
        }
      }

      setLoading(false);
    };

    if (taskId) loadDetail();
  }, [taskId, router]);

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    alert("Tautan khusus tugas ini berhasil disalin!");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !task) return;

    if (!teks && !tautan && !file && !submission?.gambar_url) {
      return alert("Silakan isi jawaban, tautan, atau pilih foto tugas terlebih dahulu.");
    }

    setSubmitting(true);
    let gambarUrl = submission?.gambar_url || null;

    if (file) {
      const ext = file.name.split(".").pop();
      const fileName = `tugas_${task.id}_${profile.nis_nip}_${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("school-assets")
        .upload(fileName, file, { upsert: true });

      if (upErr) {
        alert("Gagal mengunggah foto: " + upErr.message);
        setSubmitting(false);
        return;
      }

      const { data: pub } = supabase.storage.from("school-assets").getPublicUrl(fileName);
      gambarUrl = pub.publicUrl;
    }

    const payload = {
      assignment_id: task.id,
      student_id: profile.id,
      jawaban_teks: teks || null,
      tautan_eksternal: tautan || null,
      gambar_url: gambarUrl,
      submitted_at: new Date().toISOString(),
    };

    const { data: saved, error } = submission
      ? await supabase.from("submissions").update(payload).eq("id", submission.id).select().single()
      : await supabase.from("submissions").insert(payload).select().single();

    setSubmitting(false);

    if (!error) {
      setSubmission(saved);
      alert("Jawaban berhasil dikirim pada halaman tugas ini!");
    } else {
      alert("Gagal mengirim jawaban: " + error.message);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm">Membuka Halaman Tugas...</div>;
  }

  const theme = THEME_CONFIG[task?.tema_warna || "blue"] || THEME_CONFIG.blue;
  const isGraded =
    submission && submission.nilai !== null && submission.nilai !== undefined;

  return (
    <div className={`min-h-screen ${theme.bgPage} py-8 px-4 text-slate-900`}>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <button
            onClick={() =>
              router.push(
                profile?.role === "guru" ? "/pembelajaran/ruang-guru" : "/pembelajaran"
              )
            }
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Tugas
          </button>

          <button
            onClick={handleCopyUrl}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50"
          >
            <Share2 className="w-3.5 h-3.5" /> Salin URL Tugas
          </button>
        </div>

        <div
          className={`bg-gradient-to-r ${theme.headerGradient} text-white p-6 md:p-8 rounded-2xl shadow-sm space-y-3`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm">
              {task.tipe_tugas === "program_sekolah"
                ? "Program Sekolah"
                : task.mata_pelajaran || "Mata Pelajaran"}
            </span>
            {task.rombel_target && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-black/20">
                Kelas: {task.rombel_target}
              </span>
            )}
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold leading-tight">{task.judul}</h1>

          {task.tenggat_waktu && (
            <p className="text-xs text-white/90 flex items-center gap-1.5 pt-1">
              <Calendar className="w-4 h-4" /> Tenggat Waktu:{" "}
              {new Date(task.tenggat_waktu).toLocaleString("id-ID")}
            </p>
          )}
        </div>

        <div className={`bg-white p-6 rounded-2xl border ${theme.borderAccent} space-y-3`}>
          <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 flex items-center gap-2">
            <BookOpen className="w-4 h-4" /> Instruksi & Materi Tugas
          </h2>
          <div
            className={`p-4 rounded-xl border ${theme.softBox} text-sm text-slate-800 whitespace-pre-line leading-relaxed`}
          >
            {task.deskripsi}
          </div>
        </div>

        {profile?.role === "siswa" && (
          <div className={`bg-white p-6 rounded-2xl border ${theme.borderAccent} space-y-5`}>
            <div className="flex flex-wrap justify-between items-center gap-3 border-b pb-4">
              <div>
                <h2 className="font-bold text-lg text-slate-900">Lembar Pengerjaan Siswa</h2>
                <p className="text-xs text-slate-500">
                  {profile.full_name} • NIS: {profile.nis_nip}
                </p>
              </div>

              {submission ? (
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Sudah Dikumpulkan
                </span>
              ) : (
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-600 inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4" /> Belum Dikerjakan
                </span>
              )}
            </div>

            {(isGraded || submission?.catatan_guru) && (
              <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex flex-wrap justify-between items-center gap-4">
                <div className="space-y-1">
                  <span className="text-xs font-bold text-emerald-800 uppercase">
                    Umpan Balik & Koreksi Guru
                  </span>
                  <p className="text-sm text-emerald-950">
                    {submission.catatan_guru || "Tugas telah diperiksa oleh guru."}
                  </p>
                </div>
                {isGraded && (
                  <div className="bg-white px-4 py-2 rounded-xl border border-emerald-200 text-center">
                    <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" /> NILAI AKHIR
                    </span>
                    <p className="text-2xl font-extrabold text-emerald-700">{submission.nilai}</p>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {task.format_tugas === "tautan_eksternal" ? (
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    Tautan Hasil Tugas (Google Drive / Quizizz / Form)
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://..."
                    value={tautan}
                    onChange={(e) => setTautan(e.target.value)}
                    className="w-full border rounded-xl p-3 text-sm"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                      Jawaban Tertulis / Esai
                    </label>
                    <textarea
                      rows={5}
                      placeholder="Ketik jawaban lengkap Anda di sini..."
                      value={teks}
                      onChange={(e) => setTeks(e.target.value)}
                      className="w-full border rounded-xl p-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                      Unggah Foto Hasil Pengerjaan (Opsional)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="text-xs"
                    />
                    {submission?.gambar_url && (
                      <div className="mt-2">
                        <a
                          href={submission.gambar_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Lihat Foto Jawaban Sebelumnya
                        </a>
                      </div>
                    )}
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`w-full ${theme.button} text-white py-3 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 disabled:opacity-60`}
              >
                <Send className="w-4 h-4" />
                {submitting
                  ? "Mengirim Jawaban..."
                  : submission
                  ? "Perbarui Jawaban Tugas"
                  : "Kirim Jawaban Sekarang"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DetailTugasPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Memuat Halaman Tugas...</div>}>
      <DetailTugasContent />
    </Suspense>
  );
}