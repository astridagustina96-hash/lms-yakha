"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  Users,
  Layers,
  LogOut,
  Pencil,
  Trash2,
  CheckCircle,
  ClipboardList,
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"users" | "school_data" | "program_task">("users");
  const [profiles, setProfiles] = useState<any[]>([]);
  const [schoolData, setSchoolData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // State Form User (Guru / Siswa)
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userForm, setUserForm] = useState({
    email: "",
    password: "",
    nis_nip: "",
    full_name: "",
    role: "siswa",
    rombel: "",
    mata_pelajaran: "",
    rombel_diampu: "",
    prestasi: "",
  });

  // State Form Data Sekolah (Ekskul / Program / Lulusan)
  const [editingSchoolId, setEditingSchoolId] = useState<number | null>(null);
  const [schoolForm, setSchoolForm] = useState({
    kategori: "ekstrakurikuler",
    judul: "",
    deskripsi: "",
    tahun_lulus: "",
    gambar_url: "",
  });

  // State Form Tugas Program Sekolah
  const [programTaskForm, setProgramTaskForm] = useState({
    judul: "",
    deskripsi: "",
  });

  // Validasi hanya Admin yang boleh mengakses
  useEffect(() => {
    const checkAdminAndFetch = async () => {
      const res = await fetch("/api/auth/me");
      const { user } = await res.json();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data: me } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (me?.role !== "admin") {
        alert("Akses ditolak. Halaman ini khusus Admin.");
        router.push("/");
        return;
      }

      await refreshData();
      setLoading(false);
    };

    checkAdminAndFetch();
  }, [router]);

  const refreshData = async () => {
    const [{ data: pData }, { data: sData }] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("school_data").select("*").order("id", { ascending: false }),
    ]);
    setProfiles(pData || []);
    setSchoolData(sData || []);
  };

  // Simpan User Baru atau Edit User yang Sudah Ada
  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingUserId) {
      // Mode Edit Profil
      const { error } = await supabase
        .from("profiles")
        .update({
          nis_nip: userForm.nis_nip,
          full_name: userForm.full_name,
          role: userForm.role,
          rombel: userForm.role === "siswa" ? userForm.rombel : null,
          mata_pelajaran: userForm.role === "guru" ? userForm.mata_pelajaran : null,
          rombel_diampu:
            userForm.role === "guru" && userForm.rombel_diampu
              ? userForm.rombel_diampu.split(",").map((r) => r.trim())
              : [],
          prestasi: userForm.prestasi,
        })
        .eq("id", editingUserId);

      if (!error) {
        alert("Data pengguna berhasil diperbarui!");
        setEditingUserId(null);
        resetUserForm();
        refreshData();
      } else {
        alert("Gagal memperbarui data: " + error.message);
      }
    } else {
      // Mode Tambah Akun Baru via API Server
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userForm),
      });
      const result = await res.json();

      if (res.ok) {
        alert("Akun Guru/Siswa berhasil dibuat dan disimpan ke database!");
        resetUserForm();
        refreshData();
      } else {
        alert("Error: " + result.error);
      }
    }
  };

  const resetUserForm = () => {
    setUserForm({
      email: "",
      password: "",
      nis_nip: "",
      full_name: "",
      role: "siswa",
      rombel: "",
      mata_pelajaran: "",
      rombel_diampu: "",
      prestasi: "",
    });
  };

  const startEditUser = (user: any) => {
    setEditingUserId(user.id);
    setUserForm({
      email: "",
      password: "",
      nis_nip: user.nis_nip,
      full_name: user.full_name,
      role: user.role,
      rombel: user.rombel || "",
      mata_pelajaran: user.mata_pelajaran || "",
      rombel_diampu: user.rombel_diampu ? user.rombel_diampu.join(", ") : "",
      prestasi: user.prestasi || "",
    });
  };

  // Simpan Data Sekolah (Ekskul, Program, Lulusan)
  const handleSaveSchoolData = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingSchoolId) {
      const { error } = await supabase
        .from("school_data")
        .update(schoolForm)
        .eq("id", editingSchoolId);

      if (!error) {
        alert("Data sekolah berhasil diperbarui!");
        setEditingSchoolId(null);
        setSchoolForm({
          kategori: "ekstrakurikuler",
          judul: "",
          deskripsi: "",
          tahun_lulus: "",
          gambar_url: "",
        });
        refreshData();
      }
    } else {
      const { error } = await supabase.from("school_data").insert(schoolForm);
      if (!error) {
        alert("Data sekolah berhasil ditambahkan!");
        setSchoolForm({
          kategori: "ekstrakurikuler",
          judul: "",
          deskripsi: "",
          tahun_lulus: "",
          gambar_url: "",
        });
        refreshData();
      }
    }
  };

  const handleDeleteSchoolData = async (id: number) => {
    if (!confirm("Hapus data ini secara permanen?")) return;
    await supabase.from("school_data").delete().eq("id", id);
    refreshData();
  };

  // Buat Tugas Tambahan Program Sekolah
  const handleCreateProgramTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("assignments").insert({
      judul: programTaskForm.judul,
      deskripsi: programTaskForm.deskripsi,
      tipe_tugas: "program_sekolah",
      format_tugas: "esai_gambar",
    });

    if (!error) {
      alert("Tugas Program Sekolah berhasil diterbitkan ke halaman siswa!");
      setProgramTaskForm({ judul: "", deskripsi: "" });
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }); router.push("/login");
  };

  if (loading) return <div className="p-10 text-center text-sm">Memuat Dashboard Admin...</div>;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Dashboard */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Panel Kendali Administrator</h1>
            <p className="text-sm text-slate-500">
              Kelola database akun guru, siswa, ekstrakurikuler, program unggulan, dan alumni.
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 text-red-700 text-sm font-medium hover:bg-red-100"
          >
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </div>

        {/* Tab Menu Admin */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab("users")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium ${
              activeTab === "users"
                ? "bg-blue-600 text-white"
                : "bg-white border text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Users className="w-4 h-4" /> Kelola Guru & Siswa
          </button>
          <button
            onClick={() => setActiveTab("school_data")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium ${
              activeTab === "school_data"
                ? "bg-blue-600 text-white"
                : "bg-white border text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Layers className="w-4 h-4" /> Ekskul, Program & Lulusan
          </button>
          <button
            onClick={() => setActiveTab("program_task")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium ${
              activeTab === "program_task"
                ? "bg-blue-600 text-white"
                : "bg-white border text-slate-600 hover:bg-slate-100"
            }`}
          >
            <ClipboardList className="w-4 h-4" /> Tugas Program Sekolah
          </button>
        </div>

        {/* KONTEN TAB 1: KELOLA GURU & SISWA */}
        {activeTab === "users" && (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Form Input / Edit */}
            <form
              onSubmit={handleSaveUser}
              className="bg-white p-6 rounded-2xl border space-y-3.5 h-fit"
            >
              <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-600" />
                {editingUserId ? "Edit Data Pengguna" : "Tambah Akun Baru"}
              </h2>

              <div>
                <label className="text-xs font-semibold text-slate-600">Peran Akun</label>
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm mt-1 bg-white"
                >
                  <option value="siswa">Siswa</option>
                  <option value="guru">Guru</option>
                </select>
              </div>

              {!editingUserId && (
                <>
                  <input
                    type="email"
                    placeholder="Email Login (contoh: budi@sekolah.id)"
                    required
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    className="w-full border rounded-lg p-2 text-sm"
                  />
                  <input
                    type="password"
                    placeholder="Password Login (min. 6 karakter)"
                    required
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    className="w-full border rounded-lg p-2 text-sm"
                  />
                </>
              )}

              <input
                type="text"
                placeholder={userForm.role === "guru" ? "NIP Guru" : "NIS Siswa"}
                required
                value={userForm.nis_nip}
                onChange={(e) => setUserForm({ ...userForm, nis_nip: e.target.value })}
                className="w-full border rounded-lg p-2 text-sm"
              />
              <input
                type="text"
                placeholder="Nama Lengkap beserta Gelar"
                required
                value={userForm.full_name}
                onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                className="w-full border rounded-lg p-2 text-sm"
              />

              {userForm.role === "siswa" ? (
                <input
                  type="text"
                  placeholder="Rombel / Kelas (contoh: XI IPA 2)"
                  required
                  value={userForm.rombel}
                  onChange={(e) => setUserForm({ ...userForm, rombel: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm"
                />
              ) : (
                <>
                  <input
                    type="text"
                    placeholder="Mata Pelajaran yang Diampu"
                    required
                    value={userForm.mata_pelajaran}
                    onChange={(e) =>
                      setUserForm({ ...userForm, mata_pelajaran: e.target.value })
                    }
                    className="w-full border rounded-lg p-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Rombel Diampu (pisahkan koma: X-1, X-2)"
                    value={userForm.rombel_diampu}
                    onChange={(e) =>
                      setUserForm({ ...userForm, rombel_diampu: e.target.value })
                    }
                    className="w-full border rounded-lg p-2 text-sm"
                  />
                </>
              )}

              <textarea
                rows={2}
                placeholder="Catatan Prestasi (opsional)"
                value={userForm.prestasi}
                onChange={(e) => setUserForm({ ...userForm, prestasi: e.target.value })}
                className="w-full border rounded-lg p-2 text-sm"
              />

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700"
                >
                  {editingUserId ? "Simpan Perubahan" : "Daftarkan Akun"}
                </button>
                {editingUserId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingUserId(null);
                      resetUserForm();
                    }}
                    className="px-3 py-2 bg-slate-200 rounded-xl text-xs font-medium"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>

            {/* Tabel Daftar Akun */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border overflow-x-auto">
              <h2 className="font-bold text-lg text-slate-900 mb-4">
                Database Guru & Siswa Terdaftar
              </h2>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase text-slate-400">
                    <th className="py-2.5 px-3">NIS/NIP</th>
                    <th className="py-2.5 px-3">Nama</th>
                    <th className="py-2.5 px-3">Peran</th>
                    <th className="py-2.5 px-3">Keterangan</th>
                    <th className="py-2.5 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {profiles
                    .filter((p) => p.role !== "admin")
                    .map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-mono text-xs">{p.nis_nip}</td>
                        <td className="py-3 px-3 font-semibold">{p.full_name}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`text-xs px-2 py-0.5 rounded font-semibold uppercase ${
                              p.role === "guru"
                                ? "bg-purple-100 text-purple-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {p.role}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600">
                          {p.role === "guru" ? p.mata_pelajaran : p.rombel}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => startEditUser(p)}
                            className="inline-flex items-center gap-1 text-xs bg-amber-50 text-amber-700 px-2.5 py-1.5 rounded-lg hover:bg-amber-100"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* KONTEN TAB 2: EKSTRAKURIKULER, PROGRAM & LULUSAN */}
        {activeTab === "school_data" && (
          <div className="grid lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleSaveSchoolData}
              className="bg-white p-6 rounded-2xl border space-y-3.5 h-fit"
            >
              <h2 className="font-bold text-lg text-slate-900">
                {editingSchoolId ? "Edit Data Sekolah" : "Tambah Data Sekolah"}
              </h2>

              <select
                value={schoolForm.kategori}
                onChange={(e) => setSchoolForm({ ...schoolForm, kategori: e.target.value })}
                className="w-full border rounded-lg p-2.5 text-sm bg-white"
              >
                <option value="ekstrakurikuler">Ekstrakurikuler</option>
                <option value="program">Program Sekolah</option>
                <option value="lulusan">Data Lulusan / Alumni</option>
              </select>

              <input
                type="text"
                placeholder="Judul / Nama Ekskul / Nama Lulusan"
                required
                value={schoolForm.judul}
                onChange={(e) => setSchoolForm({ ...schoolForm, judul: e.target.value })}
                className="w-full border rounded-lg p-2.5 text-sm"
              />

              {schoolForm.kategori === "lulusan" && (
                <input
                  type="text"
                  placeholder="Tahun Lulus (contoh: 2025)"
                  value={schoolForm.tahun_lulus}
                  onChange={(e) =>
                    setSchoolForm({ ...schoolForm, tahun_lulus: e.target.value })
                  }
                  className="w-full border rounded-lg p-2.5 text-sm"
                />
              )}

              <textarea
                rows={4}
                placeholder="Deskripsi lengkap atau pencapaian lulusan..."
                required
                value={schoolForm.deskripsi}
                onChange={(e) => setSchoolForm({ ...schoolForm, deskripsi: e.target.value })}
                className="w-full border rounded-lg p-2.5 text-sm"
              />

              <input
                type="url"
                placeholder="URL Foto Dokumentasi (opsional)"
                value={schoolForm.gambar_url}
                onChange={(e) => setSchoolForm({ ...schoolForm, gambar_url: e.target.value })}
                className="w-full border rounded-lg p-2.5 text-sm"
              />

              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700"
              >
                {editingSchoolId ? "Simpan Perubahan" : "Tambahkan ke Direktori"}
              </button>
            </form>

            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border space-y-3">
              <h2 className="font-bold text-lg text-slate-900">Daftar Data Publik Sekolah</h2>
              {schoolData.map((item) => (
                <div
                  key={item.id}
                  className="border rounded-xl p-4 flex justify-between items-start gap-4"
                >
                  <div>
                    <span className="text-[11px] uppercase font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                      {item.kategori} {item.tahun_lulus && `• ${item.tahun_lulus}`}
                    </span>
                    <h3 className="font-bold text-slate-900 mt-1">{item.judul}</h3>
                    <p className="text-xs text-slate-600 mt-1">{item.deskripsi}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        setEditingSchoolId(item.id);
                        setSchoolForm({
                          kategori: item.kategori,
                          judul: item.judul,
                          deskripsi: item.deskripsi,
                          tahun_lulus: item.tahun_lulus || "",
                          gambar_url: item.gambar_url || "",
                        });
                      }}
                      className="p-2 bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteSchoolData(item.id)}
                      className="p-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* KONTEN TAB 3: TUGAS TAMBAHAN PROGRAM SEKOLAH */}
        {activeTab === "program_task" && (
          <div className="max-w-xl bg-white p-6 rounded-2xl border space-y-4">
            <h2 className="font-bold text-lg text-slate-900">
              Terbitkan Tugas Program Sekolah
            </h2>
            <p className="text-xs text-slate-500">
              Tugas ini akan muncul di bagian khusus pada halaman Pembelajaran Siswa (terpisah
              dari tugas mata pelajaran guru) dengan format jawaban tulisan dan unggah foto.
            </p>
            <form onSubmit={handleCreateProgramTask} className="space-y-3">
              <input
                type="text"
                placeholder="Judul Kegiatan Program (contoh: Laporan Literasi Pagi)"
                required
                value={programTaskForm.judul}
                onChange={(e) =>
                  setProgramTaskForm({ ...programTaskForm, judul: e.target.value })
                }
                className="w-full border rounded-lg p-2.5 text-sm"
              />
              <textarea
                rows={4}
                placeholder="Instruksi pengerjaan untuk siswa..."
                required
                value={programTaskForm.deskripsi}
                onChange={(e) =>
                  setProgramTaskForm({ ...programTaskForm, deskripsi: e.target.value })
                }
                className="w-full border rounded-lg p-2.5 text-sm"
              />
              <button
                type="submit"
                className="bg-amber-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-amber-700 flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" /> Terbitkan Tugas Program
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}