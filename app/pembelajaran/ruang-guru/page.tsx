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
  FileText,
  Trash2,
  MessageSquare,
  Clock,
  Award,
  Check,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const TEACHER_THEMES = [
  {
    id: "blue",
    badge: "bg-blue-100 text-blue-700",
    btn: "bg-blue-600 hover:bg-blue-700",
    cardActive: "border-blue-600 bg-blue-50/70 ring-1 ring-blue-600",
    cardIdle: "border-blue-200 bg-blue-50/30 hover:bg-blue-50/60",
    dot: "bg-blue-600",
  },
  {
    id: "cyan",
    badge: "bg-cyan-100 text-cyan-700",
    btn: "bg-cyan-600 hover:bg-cyan-700",
    cardActive: "border-cyan-600 bg-cyan-50/70 ring-1 ring-cyan-600",
    cardIdle: "border-cyan-200 bg-cyan-50/30 hover:bg-cyan-50/60",
    dot: "bg-cyan-600",
  },
  {
    id: "rose",
    badge: "bg-rose-100 text-rose-700",
    btn: "bg-rose-600 hover:bg-rose-700",
    cardActive: "border-rose-600 bg-rose-50/70 ring-1 ring-rose-600",
    cardIdle: "border-rose-200 bg-rose-50/30 hover:bg-rose-50/60",
    dot: "bg-rose-600",
  },
  {
    id: "indigo",
    badge: "bg-indigo-100 text-indigo-700",
    btn: "bg-indigo-600 hover:bg-indigo-700",
    cardActive: "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600",
    cardIdle: "border-indigo-200 bg-indigo-50/30 hover:bg-indigo-50/60",
    dot: "bg-indigo-600",
  },
  {
    id: "teal",
    badge: "bg-teal-100 text-teal-700",
    btn: "bg-teal-600 hover:bg-teal-700",
    cardActive: "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600",
    cardIdle: "border-teal-200 bg-teal-50/30 hover:bg-teal-50/60",
    dot: "bg-teal-600",
  },
  {
    id: "fuchsia",
    badge: "bg-fuchsia-100 text-fuchsia-700",
    btn: "bg-fuchsia-600 hover:bg-fuchsia-700",
    cardActive: "border-fuchsia-600 bg-fuchsia-50/70 ring-1 ring-fuchsia-600",
    cardIdle: "border-fuchsia-200 bg-fuchsia-50/30 hover:bg-fuchsia-50/60",
    dot: "bg-fuchsia-600",
  },
  {
    id: "sky",
    badge: "bg-sky-100 text-sky-700",
    btn: "bg-sky-600 hover:bg-sky-700",
    cardActive: "border-sky-600 bg-sky-50/70 ring-1 ring-sky-600",
    cardIdle: "border-sky-200 bg-sky-50/30 hover:bg-sky-50/60",
    dot: "bg-sky-600",
  },
];

function getAutoTeacherTheme(seedText: string) {
  const clean = (seedText || "guru").toLowerCase().trim();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % TEACHER_THEMES.length;
  return TEACHER_THEMES[index];
}

export default function RuangGuruPage() {
  const router = useRouter();
  const [guru, setGuru] = useState<any>(null);
  const [availableRombels, setAvailableRombels] = useState<string[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [classStudents, setClassStudents] = useState<any[]>([]);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [filterStatus, setFilterStatus] = useState<"all" | "ungraded" | "graded" | "missing">("all");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);

  const [taskForm, setTaskForm] = useState({
    judul: "",
    deskripsi: "",
    rombel_target: "",
    format_tugas: "esai_gambar",
    tenggat_waktu: "",
  });

  const [grades, setGrades] = useState<{
    [key: number]: { nilai: string; catatan: string };
  }>({});

  useEffect(() => {
    const initGuru = async () => {
      const res = await fetch("/api/auth/me");
      const { user } = await res.json();
      if (!user) return router.push("/login");

      const [{ data: profile }, { data: settings }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("school_settings").select("daftar_rombel").eq("id", 1).single(),
      ]);

      if (!profile || String(profile.role || "").toLowerCase() !== "guru") {
        alert("Akses khusus Guru.");
        return router.push("/");
      }

      setGuru(profile);

      const guruRombels = Array.isArray(profile.rombel_diampu)
        ? profile.rombel_diampu.map((r: any) => String(r).trim()).filter(Boolean)
        : String(profile.rombel_diampu || "")
            .split(",")
            .map((r) => r.trim())
            .filter(Boolean);

      const masterRombels = Array.isArray(settings?.daftar_rombel)
        ? settings.daftar_rombel
        : [];

      const rombelOptions = guruRombels.length > 0 ? guruRombels : masterRombels;
      setAvailableRombels(rombelOptions);
      if (rombelOptions.length === 1) {
        setTaskForm((prev) => ({ ...prev, rombel_target: rombelOptions[0] }));
      }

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

    const { data: subData, error: subError } = await supabase
      .from("submissions")
      .select("*")
      .eq("assignment_id", task.id)
      .order("submitted_at", { ascending: false });

    if (subError) {
      console.error("Error mengambil jawaban:", subError.message);
    }

    const rawSubs = subData || [];

    const { data: allStudents } = await supabase
      .from("profiles")
      .select("id, full_name, nis_nip, rombel")
      .eq("role", "siswa");

    const studentList = allStudents || [];
    const studentMap = new Map(studentList.map((st) => [st.id, st]));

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

    if (!taskForm.rombel_target.trim()) {
      alert("Silakan pilih Kelas / Rombel Tujuan terlebih dahulu.");
      return;
    }

    const autoTheme = getAutoTeacherTheme(String(guru.id || guru.mata_pelajaran));

    const { data, error } = await supabase
      .from("assignments")
      .insert({
        guru_id: guru.id,
        mata_pelajaran: guru.mata_pelajaran || "Mapel",
        tipe_tugas: "mapel",
        tema_warna: autoTheme.id,
        judul: taskForm.judul.trim(),
        deskripsi: taskForm.deskripsi.trim(),
        rombel_target: taskForm.rombel_target.trim(),
        format_tugas: taskForm.format_tugas,
        tenggat_waktu: taskForm.tenggat_waktu || null,
      })
      .select()
      .single();

    if (error) {
      alert("Gagal membuat tugas: " + error.message);
      return;
    }

    setTaskForm({
      judul: "",
      deskripsi: "",
      rombel_target: availableRombels.length === 1 ? availableRombels[0] : "",
      format_tugas: "esai_gambar",
      tenggat_waktu: "",
    });

    await fetchTasks(guru.id);
    if (data) await handleSelectTask(data);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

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

  const teacherTheme = getAutoTeacherTheme(String(guru?.id || guru?.mata_pelajaran));

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 text-slate-900">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Profil Guru (Warna Otomatis Unik per Guru) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex flex-wrap justify-between items-center gap-4">
          <div>
            <span
              className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 ${teacherTheme.badge}`}
            >
              <span className={`w-2 h-2 rounded-full ${teacherTheme.dot}`} />
              Ruang Guru • {guru?.mata_pelajaran || "Mata Pelajaran"}
            </span>
            <h1 className="text-2xl font-bold text-slate-900 mt-2">{guru?.full_name}</h1>
            <p className="text-xs text-slate-500">
              NIP: {guru?.nis_nip} • Rombel Diampu:{" "}
              {availableRombels.length > 0 ? availableRombels.join(", ") : "Semua Kelas"}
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
          {/* Kolom Kiri: Form Buat Tugas Baru (Tanpa Pilihan Warna Manual) */}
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
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Kelas / Rombel Tujuan{" "}
                {taskForm.rombel_target && (
                  <span className="text-blue-600 font-bold">({taskForm.rombel_target})</span>
                )}
              </label>

              {availableRombels.length > 0 ? (
                <div className="grid grid-cols-3 gap-1.5 p-2.5 border rounded-xl bg-slate-50 max-h-40 overflow-y-auto">
                  {availableRombels.map((kelas) => {
                    const isSelected = taskForm.rombel_target === kelas;
                    return (
                      <button
                        key={kelas}
                        type="button"
                        onClick={() => setTaskForm({ ...taskForm, rombel_target: kelas })}
                        className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold border transition ${
                          isSelected
                            ? `${teacherTheme.btn} text-white border-transparent shadow-xs`
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 shrink-0" />}
                        <span>{kelas}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <input
                  type="text"
                  required
                  placeholder="Contoh: VII A"
                  value={taskForm.rombel_target}
                  onChange={(e) => setTaskForm({ ...taskForm, rombel_target: e.target.value })}
                  className="w-full border rounded-lg p-2.5 text-sm mt-1"
                />
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Format Pengumpulan</label>
              <select
                value={taskForm.format_tugas}
                onChange={(e) => setTaskForm({ ...taskForm, format_tugas: e.target.value })}
                className="w-full border rounded-lg p-2.5 text-sm mt-1 bg-white"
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
              className={`w-full text-white py-2.5 rounded-xl text-sm font-semibold transition ${teacherTheme.btn}`}
            >
              Terbitkan Tugas
            </button>
          </form>

          {/* Kolom Tengah & Kanan: Daftar Tugas + Panel Penilaian & Komentar */}
          <div className="lg:col-span-2 space-y-6">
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
                          ? teacherTheme.cardActive
                          : teacherTheme.cardIdle
                      }`}
                    >
                      <div>
                        <span
                          className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded inline-flex items-center gap-1.5 ${teacherTheme.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${teacherTheme.dot}`} />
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

                          {sub.jawaban_teks && (
                            <div className="bg-white p-3 rounded-lg border text-sm text-slate-800 whitespace-pre-line">
                              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mb-1">
                                <FileText className="w-3 h-3" /> JAWABAN SISWA:
                              </span>
                              {sub.jawaban_teks}
                            </div>
                          )}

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