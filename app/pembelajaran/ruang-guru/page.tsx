"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  PlusCircle,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  LogOut,
  Users,
  FileText,
  Trash2,
  MessageSquare,
  Clock,
  Award,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function RuangGuruPage() {
  const router = useRouter();
  const [guru, setGuru] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [classStudents, setClassStudents] = useState<any[]>([]);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [filterStatus, setFilterStatus] = useState<"all" | "ungraded" | "graded" | "missing">("all");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);

  // Form Pembuatan Tugas Baru
  const [taskForm, setTaskForm] = useState({
    judul: "",
    deskripsi: "",
    rombel_target: "",
    format_tugas: "esai_gambar",
    tenggat_waktu: "",
    tema_warna: "blue",
  });

  // State Input Nilai & Komentar Guru per Submission
  const [grades, setGrades] = useState<{
    [key: number]: { nilai: string; catatan: string };
  }>({});

  useEffect(() => {
    const initGuru = async () => {
      const res = await fetch("/api/auth/me");
      const { user } = await res.json();
      if (!user) return router.push("/login");

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!profile || profile.role !== "guru") {
        alert("Akses khusus Guru.");
        return router.push("/");
      }

      setGuru(profile);
      await fetchTasks(profile.id);
      setLoading(false);
    };

    initGuru();
  }, [router]);

  const fetchTasks = async (guruId: string) => {
    const { data } = await supabase
      .from("assignments")
      .select("*")
      .eq("guru_id", guruId)
      .order("created_at", { ascending: false });

    const list = data || [];
    setAssignments(list);
    if (list.length > 0 && !selectedTask) {
      handleSelectTask(list[0]);
    }
  };

const handleSelectTask = async (task: any) => {
    setSelectedTask(task);
    setFilterStatus("all");

    // 1. Ambil seluruh jawaban yang masuk untuk tugas ini tanpa bergantung pada nama foreign key
    const { data: subData, error: subError } = await supabase
      .from("submissions")
      .select("*")
      .eq("assignment_id", task.id)
      .order("submitted_at", { ascending: false });

    if (subError) {
      console.error("Error mengambil jawaban:", subError.message);
    }

    const rawSubs = subData || [];

    // 2. Ambil seluruh profil siswa dari database untuk mencocokkan nama & NIS
    const { data: allStudents } = await supabase
      .from("profiles")
      .select("id, full_name, nis_nip, rombel")
      .eq("role", "siswa");

    const studentList = allStudents || [];
    const studentMap = new Map(studentList.map((st) => [st.id, st]));

    // Gabungkan data jawaban dengan profil siswa (mendukung student_id maupun siswa_id)
    const subs = rawSubs.map((s) => {
      const uid = s.student_id || s.siswa_id || s.user_id;
      return {
        ...s,
        student_id: uid,
        profiles: studentMap.get(uid) || {
          full_name: "Siswa",
          nis_nip: "-",
          rombel: task.rombel_target || "-",
        },
      };
    });

    setSubmissions(subs);

    // 3. Filter siswa pada rombel_target untuk daftar "Belum Mengumpulkan"
    if (task.rombel_target) {
      const targetRombel = task.rombel_target.toLowerCase().trim();
      setClassStudents(
        studentList.filter(
          (st) => st.rombel && st.rombel.toLowerCase().trim() === targetRombel
        )
      );
    } else {
      setClassStudents([]);
    }

    // 4. Isi state nilai dan komentar awal
    const initialGrades: { [key: number]: { nilai: string; catatan: string } } = {};
    subs.forEach((s) => {
      initialGrades[s.id] = {
        nilai: s.nilai !== null && s.nilai !== undefined ? String(s.nilai) : "",
        catatan: s.catatan_guru || "",
      };
    });
    setGrades(initialGrades);
  };

  const handleSaveGrade = async (subId: number) => {
    const entry = grades[subId];
    if (!entry) return;

    setSavingId(subId);
    const numericScore = entry.nilai !== "" ? Number(entry.nilai) : null;

    const { error } = await supabase
      .from("submissions")
      .update({
        nilai: numericScore,
        catatan_guru: entry.catatan.trim() || null,
      })
      .eq("id", subId);

    setSavingId(null);

    if (!error) {
      setSubmissions((prev) =>
        prev.map((item) =>
          item.id === subId
            ? { ...item, nilai: numericScore, catatan_guru: entry.catatan.trim() || null }
            : item
        )
      );
      alert("Nilai dan komentar berhasil disimpan!");
    } else {
      console.error("Detail error simpan nilai:", error);
      alert("Gagal menyimpan penilaian: " + error.message);
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    if (!confirm("Hapus tugas ini beserta seluruh jawaban dan nilai siswa di dalamnya?")) return;
    await supabase.from("assignments").delete().eq("id", taskId);
    setSelectedTask(null);
    setSubmissions([]);
    setClassStudents([]);
    if (guru) fetchTasks(guru.id);
  };

  const handleCreateTask = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!guru) return;

    const { data, error } = await supabase
      .from("assignments")
      .insert({
        guru_id: guru.id,
        judul: taskForm.judul.trim(),
        deskripsi: taskForm.deskripsi.trim(),
        rombel_target: taskForm.rombel_target.trim(),
        format_tugas: taskForm.format_tugas,
        tenggat_waktu: taskForm.tenggat_waktu || null,
      })
      .select()
      .single();

    if (error) {
      console.error("Gagal membuat tugas:", error);
      alert("Gagal membuat tugas: " + error.message);
      return;
    }

    setTaskForm({
      judul: "",
      deskripsi: "",
      rombel_target: "",
      format_tugas: "esai_gambar",
      tenggat_waktu: "",
      tema_warna: "blue",
    });

    await fetchTasks(guru.id);
    if (data) await handleSelectTask(data);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }); router.push("/login");;
  };

  // Hitung statistik pengumpulan & siswa yang belum mengumpulkan
  const submittedStudentIds = new Set(submissions.map((s) => s.student_id));
  const missingStudents = classStudents.filter((st) => !submittedStudentIds.has(st.id));
  const gradedCount = submissions.filter((s) => s.nilai !== null && s.nilai !== undefined).length;
  const ungradedCount = submissions.length - gradedCount;

  const filteredSubmissions = submissions.filter((s) => {
    const isGraded = s.nilai !== null && s.nilai !== undefined;
    if (filterStatus === "graded") return isGraded;
    if (filterStatus === "ungraded") return !isGraded;
    return true;
  });

  if (loading) return <div className="p-10 text-center text-sm">Memuat Ruang Guru...</div>;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 text-slate-900">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Profil Guru */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex flex-wrap justify-between items-center gap-4">
          <div>
            <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-full bg-purple-100 text-purple-700">
              Ruang Guru • {guru?.mata_pelajaran || "Mata Pelajaran"}
            </span>
            <h1 className="text-2xl font-bold text-slate-900 mt-2">{guru?.full_name}</h1>
            <p className="text-xs text-slate-500">
              NIP: {guru?.nis_nip} • Rombel Diampu:{" "}
              {guru?.rombel_diampu?.length ? guru.rombel_diampu.join(", ") : "Semua Kelas"}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 text-red-700 text-sm font-medium hover:bg-red-100"
          >
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Kolom Kiri: Form Buat Tugas Baru */}
          <form
            onSubmit={handleCreateTask}
            className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3.5 h-fit"
          >
            <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-blue-600" /> Buat Tugas Baru
            </h2>

            <div>
              <label className="text-xs font-semibold text-slate-600">Judul Tugas / Materi</label>
              <input
                type="text"
                required
                placeholder="Contoh: Latihan Soal Bab 1"
                value={taskForm.judul}
                onChange={(e) => setTaskForm({ ...taskForm, judul: e.target.value })}
                className="w-full border rounded-lg p-2.5 text-sm mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">
                Kelas / Rombel Tujuan
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: vii a"
                value={taskForm.rombel_target}
                onChange={(e) => setTaskForm({ ...taskForm, rombel_target: e.target.value })}
                className="w-full border rounded-lg p-2.5 text-sm mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Format Pengumpulan</label>
              <select
                value={taskForm.format_tugas}
                onChange={(e) => setTaskForm({ ...taskForm, format_tugas: e.target.value })}
                className="w-full border rounded-lg p-2.5 text-sm mt-1"
              >
                <option value="esai_gambar">Tulisan / Esai & Foto (Kamera/Galeri)</option>
                <option value="tautan_eksternal">Tautan Google Form / Quizizz / Drive</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">
                Instruksi / Tautan Soal
              </label>
              <textarea
                rows={4}
                required
                placeholder="Tulis instruksi pengerjaan atau tempel tautan Google Form / Quizizz..."
                value={taskForm.deskripsi}
                onChange={(e) => setTaskForm({ ...taskForm, deskripsi: e.target.value })}
                className="w-full border rounded-lg p-2.5 text-sm mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">
                Batas Waktu (Opsional)
              </label>
              <input
                type="datetime-local"
                value={taskForm.tenggat_waktu}
                onChange={(e) => setTaskForm({ ...taskForm, tenggat_waktu: e.target.value })}
                className="w-full border rounded-lg p-2.5 text-sm mt-1"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700"
            >
              Terbitkan Tugas
            </button>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                Tema Warna Halaman Tugas
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "blue", label: "Biru", dot: "bg-blue-600" },
                  { id: "emerald", label: "Hijau", dot: "bg-emerald-600" },
                  { id: "purple", label: "Ungu", dot: "bg-purple-600" },
                  { id: "amber", label: "Oranye", dot: "bg-amber-500" },
                  { id: "rose", label: "Merah", dot: "bg-rose-600" },
                  { id: "cyan", label: "Toska", dot: "bg-cyan-600" },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTaskForm({ ...taskForm, tema_warna: c.id })}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold ${
                      taskForm.tema_warna === c.id
                        ? "border-slate-900 bg-slate-100"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span className={`w-3 h-3 rounded-full ${c.dot}`} />
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </form>

          {/* Kolom Tengah & Kanan: Daftar Tugas + Panel Penilaian & Komentar */}
          <div className="lg:col-span-2 space-y-6">
            {/* Daftar Tugas yang Diberikan */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
              <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600" /> Daftar Tugas yang Diberikan
              </h2>

              {assignments.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  Belum ada tugas yang dibuat. Silakan buat tugas melalui formulir di samping.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {assignments.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => handleSelectTask(t)}
                      className={`p-4 rounded-xl border cursor-pointer transition flex justify-between items-start gap-2 ${
                        selectedTask?.id === t.id
                          ? "border-blue-600 bg-blue-50/60 ring-1 ring-blue-600"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div>
                        <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                          Kelas: {t.rombel_target}
                        </span>
                        <h3 className="font-bold text-slate-900 text-sm mt-1.5">{t.judul}</h3>
                        <p className="text-xs text-slate-500 line-clamp-2 mt-1">{t.deskripsi}</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteTask(t.id);
                        }}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Hapus Tugas"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Panel Penilaian & Komentar Langsung */}
            {selectedTask && (
              <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-5">
                <div className="flex flex-wrap justify-between items-start gap-3 border-b pb-4">
                  <div>
                    <span className="text-xs font-semibold text-blue-600">
                      Penilaian & Komentar Tugas • Kelas {selectedTask.rombel_target}
                    </span>
                    <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2 mt-0.5">
                      <Award className="w-5 h-5 text-emerald-600" /> {selectedTask.judul}
                    </h2>
                  </div>

                  {/* Ringkasan Statistik */}
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">
                      Dinilai: {gradedCount}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-semibold">
                      Perlu Dinilai: {ungradedCount}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                      Belum Kumpul: {missingStudents.length}
                    </span>
                  </div>
                </div>

                {/* Filter Tab Status */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setFilterStatus("all")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      filterStatus === "all"
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Semua Jawaban ({submissions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus("ungraded")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      filterStatus === "ungraded"
                        ? "bg-amber-600 text-white"
                        : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                    }`}
                  >
                    Perlu Dinilai ({ungradedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus("graded")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      filterStatus === "graded"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    Sudah Dinilai ({gradedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus("missing")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      filterStatus === "missing"
                        ? "bg-red-600 text-white"
                        : "bg-red-50 text-red-700 hover:bg-red-100"
                    }`}
                  >
                    Belum Mengumpulkan ({missingStudents.length})
                  </button>
                </div>

                {/* Tampilan Daftar Siswa yang Belum Mengumpulkan */}
                {filterStatus === "missing" ? (
                  missingStudents.length === 0 ? (
                    <p className="text-sm text-emerald-700 bg-emerald-50 p-4 rounded-xl">
                      Seluruh siswa di kelas {selectedTask.rombel_target} sudah mengumpulkan tugas ini.
                    </p>
                  ) : (
                    <div className="divide-y border rounded-xl overflow-hidden">
                      {missingStudents.map((st) => (
                        <div
                          key={st.id}
                          className="p-3.5 bg-white flex justify-between items-center text-sm"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">{st.full_name}</p>
                            <p className="text-xs text-slate-500">
                              NIS: {st.nis_nip} • Kelas: {st.rombel}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-red-50 text-red-700">
                            <Clock className="w-3.5 h-3.5" /> Belum Mengumpulkan
                          </span>
                        </div>
                      ))}
                    </div>
                  )
                ) : filteredSubmissions.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4">
                    Tidak ada data jawaban siswa pada kategori ini.
                  </p>
                ) : (
                  /* Daftar Jawaban Siswa + Kolom Penilaian & Komentar Langsung */
                  <div className="space-y-4">
                    {filteredSubmissions.map((sub) => {
                      const hasGrade = sub.nilai !== null && sub.nilai !== undefined;
                      return (
                        <div
                          key={sub.id}
                          className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50"
                        >
                          <div className="flex flex-wrap justify-between items-center gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-bold text-slate-900 text-sm">
                                  {sub.profiles?.full_name || "Siswa"}
                                </h3>
                                {hasGrade ? (
                                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                    Nilai: {sub.nilai}
                                  </span>
                                ) : (
                                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                    Menunggu Penilaian
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">
                                NIS: {sub.profiles?.nis_nip} • Kelas: {sub.profiles?.rombel} •
                                Dikumpulkan: {new Date(sub.submitted_at).toLocaleString("id-ID")}
                              </p>
                            </div>
                          </div>

                          {/* Isi Jawaban Teks */}
                          {sub.jawaban_teks && (
                            <div className="bg-white p-3 rounded-lg border text-sm text-slate-800 whitespace-pre-line">
                              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mb-1">
                                <FileText className="w-3 h-3" /> JAWABAN SISWA:
                              </span>
                              {sub.jawaban_teks}
                            </div>
                          )}

                          {/* Tautan Eksternal */}
                          {sub.tautan_eksternal && (
                            <a
                              href={sub.tautan_eksternal}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline bg-blue-50 px-3 py-1.5 rounded-lg"
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> Buka Tautan Jawaban Siswa
                            </a>
                          )}

                          {/* Lampiran Foto */}
                          {sub.gambar_url && (
                            <div>
                              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mb-1">
                                <ImageIcon className="w-3 h-3" /> LAMPIRAN FOTO:
                              </span>
                              <a href={sub.gambar_url} target="_blank" rel="noopener noreferrer">
                                <img
                                  src={sub.gambar_url}
                                  alt="Lampiran jawaban siswa"
                                  className="max-h-60 rounded-lg border object-contain bg-white"
                                />
                              </a>
                            </div>
                          )}

                          {/* Form Penilaian & Komentar Langsung */}
                          <div className="pt-3 border-t border-slate-200 space-y-2.5">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                              <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                              Berikan Nilai & Komentar Langsung
                            </div>
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                placeholder="Nilai (0-100)"
                                value={grades[sub.id]?.nilai ?? ""}
                                onChange={(e) =>
                                  setGrades({
                                    ...grades,
                                    [sub.id]: {
                                      ...(grades[sub.id] || { catatan: "" }),
                                      nilai: e.target.value,
                                    },
                                  })
                                }
                                className="sm:w-32 border rounded-lg p-2 text-xs font-semibold"
                              />
                              <textarea
                                rows={2}
                                placeholder="Tulis komentar, koreksi, atau apresiasi untuk siswa..."
                                value={grades[sub.id]?.catatan ?? ""}
                                onChange={(e) =>
                                  setGrades({
                                    ...grades,
                                    [sub.id]: {
                                      ...(grades[sub.id] || { nilai: "" }),
                                      catatan: e.target.value,
                                    },
                                  })
                                }
                                className="flex-1 border rounded-lg p-2 text-xs"
                              />
                              <button
                                type="button"
                                disabled={savingId === sub.id}
                                onClick={() => handleSaveGrade(sub.id)}
                                className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-emerald-700 flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                {savingId === sub.id ? "Menyimpan..." : "Simpan Nilai & Komentar"}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}