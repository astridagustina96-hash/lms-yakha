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
  Home,
  Upload,
  Save,
  Newspaper,
  Eye,
  EyeOff,
  Search,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "home_settings" | "users" | "school_data" | "informasi" | "program_task"
  >("home_settings");
  const [profiles, setProfiles] = useState<any[]>([]);
  const [schoolData, setSchoolData] = useState<any[]>([]);
  const [informasiList, setInformasiList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingAsset, setUploadingAsset] = useState(false);

  // Filter & Visibilitas Password untuk Daftar Guru & Siswa
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<"all" | "guru" | "siswa">("all");
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  // State Pengaturan Beranda & Identitas Sekolah
  const [homeForm, setHomeForm] = useState({
    nama_sekolah: "",
    tagline: "",
    logo_url: "",
    hero_image_url: "",
    hero_judul: "",
    hero_subjudul: "",
    nama_kepsek: "",
    sambutan_kepsek: "",
    visi: "",
    misi: "",
    alamat: "",
    telepon: "",
    email_sekolah: "",
    instagram_url: "",
    youtube_url: "",
    promo_image_1: "",
    promo_judul_1: "",
    promo_image_2: "",
    promo_judul_2: "",
    promo_image_3: "",
    promo_judul_3: "",
  });

  // State Form User (Guru / Siswa)
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userForm, setUserForm] = useState({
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

  // State Form Informasi & Majalah Sekolah (Mading Multi-Foto)
  const [infoForm, setInfoForm] = useState({
    kategori: "Pengumuman",
    judul: "",
    konten: "",
    galeri_foto: [] as string[],
  });

  // State Form Tugas Program Sekolah dengan Tema Warna
  const [programTaskForm, setProgramTaskForm] = useState({
    sub_program: "Program Literasi",
    judul: "",
    deskripsi: "",
    tema_warna: "amber",
  });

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
    const [{ data: pData }, { data: sData }, { data: settingsData }, { data: infoData }] =
      await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("school_data").select("*").order("id", { ascending: false }),
        supabase.from("school_settings").select("*").eq("id", 1).single(),
        supabase.from("informasi").select("*").order("created_at", { ascending: false }),
      ]);
    setProfiles(pData || []);
    setSchoolData(sData || []);
    setInformasiList(infoData || []);
    if (settingsData) {
      setHomeForm({
        nama_sekolah: settingsData.nama_sekolah || "",
        tagline: settingsData.tagline || "",
        logo_url: settingsData.logo_url || "",
        hero_image_url: settingsData.hero_image_url || "",
        hero_judul: settingsData.hero_judul || "",
        hero_subjudul: settingsData.hero_subjudul || "",
        nama_kepsek: settingsData.nama_kepsek || "",
        sambutan_kepsek: settingsData.sambutan_kepsek || "",
        visi: settingsData.visi || "",
        misi: settingsData.misi || "",
        alamat: settingsData.alamat || "",
        telepon: settingsData.telepon || "",
        email_sekolah: settingsData.email_sekolah || "",
        instagram_url: settingsData.instagram_url || "",
        youtube_url: settingsData.youtube_url || "",
        promo_image_1: settingsData.promo_image_1 || "",
        promo_judul_1: settingsData.promo_judul_1 || "",
        promo_image_2: settingsData.promo_image_2 || "",
        promo_judul_2: settingsData.promo_judul_2 || "",
        promo_image_3: settingsData.promo_image_3 || "",
        promo_judul_3: settingsData.promo_judul_3 || "",
      });
    }
  };

  const handleUploadSchoolImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: "logo_url" | "hero_image_url" | "promo_image_1" | "promo_image_2" | "promo_image_3"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAsset(true);
    const ext = file.name.split(".").pop();
    const fileName = `${field}_${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("school-assets")
      .upload(fileName, file, { upsert: true });

    if (uploadError) {
      alert("Gagal mengunggah gambar: " + uploadError.message);
      setUploadingAsset(false);
      return;
    }

    const { data: publicData } = supabase.storage
      .from("school-assets")
      .getPublicUrl(fileName);

    setHomeForm((prev) => ({ ...prev, [field]: publicData.publicUrl }));
    setUploadingAsset(false);
  };

  const handleUploadSchoolDataImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAsset(true);
    const ext = file.name.split(".").pop();
    const fileName = `schooldata_${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("school-assets")
      .upload(fileName, file, { upsert: true });

    if (uploadError) {
      alert("Gagal mengunggah foto dokumentasi: " + uploadError.message);
      setUploadingAsset(false);
      return;
    }

    const { data: publicData } = supabase.storage
      .from("school-assets")
      .getPublicUrl(fileName);

    setSchoolForm((prev) => ({ ...prev, gambar_url: publicData.publicUrl }));
    setUploadingAsset(false);
  };

  const handleUploadMadingPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingAsset(true);
    const uploadedUrls: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = file.name.split(".").pop();
      const fileName = `mading_${Date.now()}_${i}.${ext}`;

      const { error } = await supabase.storage
        .from("school-assets")
        .upload(fileName, file, { upsert: true });

      if (!error) {
        const { data: pub } = supabase.storage.from("school-assets").getPublicUrl(fileName);
        uploadedUrls.push(pub.publicUrl);
      }
    }

    setInfoForm((prev) => ({
      ...prev,
      galeri_foto: [...prev.galeri_foto, ...uploadedUrls],
    }));
    setUploadingAsset(false);
  };

  const handleSaveInformasi = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("informasi").insert({
      kategori: infoForm.kategori,
      judul: infoForm.judul,
      konten: infoForm.konten,
      gambar_url: infoForm.galeri_foto[0] || null,
      galeri_foto: infoForm.galeri_foto,
    });

    if (!error) {
      alert("Informasi / Edisi Mading berhasil diterbitkan!");
      setInfoForm({ kategori: "Pengumuman", judul: "", konten: "", galeri_foto: [] });
      refreshData();
    } else {
      alert("Gagal menerbitkan informasi: " + error.message);
    }
  };

  const handleDeleteInformasi = async (id: number) => {
    if (!confirm("Hapus informasi/mading ini?")) return;
    await supabase.from("informasi").delete().eq("id", id);
    refreshData();
  };

  const handleSaveHomeSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase
      .from("school_settings")
      .update({
        ...homeForm,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (!error) {
      alert("Tampilan Beranda, Logo, dan Galeri Kegiatan berhasil diperbarui!");
    } else {
      alert("Gagal menyimpan pengaturan beranda: " + error.message);
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingUserId) {
      const res = await fetch("/api/admin/update-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingUserId,
          ...userForm,
        }),
      });

      const result = await res.json().catch(() => ({}));

      if (res.ok) {
        // Pastikan kolom password di profiles juga terupdate jika diisi
        if (userForm.password.trim()) {
          await supabase
            .from("profiles")
            .update({ password: userForm.password.trim() })
            .eq("id", editingUserId);
        }
        alert("Data guru/siswa berhasil diperbarui secara permanen!");
        setEditingUserId(null);
        resetUserForm();
        await refreshData();
      } else {
        alert("Gagal memperbarui data: " + (result.error || "Terjadi kesalahan"));
      }
    } else {
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userForm),
      });

      const rawText = await res.text();
      let result: any = {};
      try {
        result = rawText ? JSON.parse(rawText) : {};
      } catch {
        result = { error: `Status HTTP ${res.status}` };
      }

      if (res.ok) {
        // Simpan password teks ke profiles berdasarkan nis_nip agar Admin bisa melihatnya
        if (userForm.password.trim() && userForm.nis_nip.trim()) {
          await supabase
            .from("profiles")
            .update({ password: userForm.password.trim() })
            .eq("nis_nip", userForm.nis_nip.trim());
        }
        alert("Akun Guru/Siswa berhasil dibuat dan disimpan ke database!");
        resetUserForm();
        await refreshData();
      } else {
        alert("Gagal membuat akun: " + (result.error || "Terjadi kesalahan"));
      }
    }
  };

  const handleDeleteUser = async (user: any) => {
    if (!confirm(`Hapus akun ${user.full_name} (${user.nis_nip}) secara permanen?`)) return;

    const { error } = await supabase.from("profiles").delete().eq("id", user.id);
    if (!error) {
      alert("Akun berhasil dihapus!");
      if (editingUserId === user.id) {
        setEditingUserId(null);
        resetUserForm();
      }
      await refreshData();
    } else {
      alert("Gagal menghapus akun: " + error.message);
    }
  };

  const resetUserForm = () => {
    setUserForm({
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
      password: user.password || "",
      nis_nip: user.nis_nip || "",
      full_name: user.full_name || "",
      role: user.role || "siswa",
      rombel: user.rombel || "",
      mata_pelajaran: user.mata_pelajaran || "",
      rombel_diampu: Array.isArray(user.rombel_diampu)
        ? user.rombel_diampu.join(", ")
        : user.rombel_diampu || "",
      prestasi: user.prestasi || "",
    });
  };

  const toggleShowPassword = (userId: string) => {
    setVisiblePasswords((prev) => ({
      ...prev,
      [userId]: !prev[userId],
    }));
  };

  const handleSaveSchoolData = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      kategori: schoolForm.kategori,
      judul: schoolForm.judul,
      deskripsi: schoolForm.deskripsi,
      tahun_lulus: schoolForm.kategori === "lulusan" ? schoolForm.tahun_lulus || null : null,
      gambar_url: schoolForm.gambar_url || null,
    };

    if (editingSchoolId) {
      const { error } = await supabase
        .from("school_data")
        .update(payload)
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
      } else {
        alert("Gagal memperbarui data sekolah: " + error.message);
      }
    } else {
      const { error } = await supabase.from("school_data").insert(payload);
      if (!error) {
        alert("Data sekolah berhasil ditambahkan ke direktori!");
        setSchoolForm({
          kategori: "ekstrakurikuler",
          judul: "",
          deskripsi: "",
          tahun_lulus: "",
          gambar_url: "",
        });
        refreshData();
      } else {
        alert("Gagal menyimpan data sekolah: " + error.message);
      }
    }
  };

  const handleDeleteSchoolData = async (id: number) => {
    if (!confirm("Hapus data ini secara permanen?")) return;
    await supabase.from("school_data").delete().eq("id", id);
    refreshData();
  };

  const handleCreateProgramTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("assignments").insert({
      judul: programTaskForm.judul,
      deskripsi: programTaskForm.deskripsi,
      tipe_tugas: "program_sekolah",
      format_tugas: "esai_gambar",
      tema_warna: programTaskForm.tema_warna,
    });

    if (!error) {
      alert("Tugas Program Sekolah berhasil diterbitkan dengan tema warna pilihan!");
      setProgramTaskForm({
        sub_program: "Program Literasi",
        judul: "",
        deskripsi: "",
        tema_warna: "amber",
      });
    } else {
      alert("Gagal menerbitkan tugas program: " + error.message);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  // Filter daftar Guru & Siswa (kecuali admin)
  const filteredUsers = profiles.filter((u) => {
    const roleLower = (u.role || "").toLowerCase();
    if (roleLower === "admin") return false;
    if (userRoleFilter !== "all" && roleLower !== userRoleFilter) return false;
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      (u.full_name || "").toLowerCase().includes(q) ||
      (u.nis_nip || "").toLowerCase().includes(q) ||
      (u.rombel || "").toLowerCase().includes(q) ||
      (u.mata_pelajaran || "").toLowerCase().includes(q)
    );
  });

  if (loading) return <div className="p-10 text-center text-sm">Memuat Dashboard Admin...</div>;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 text-slate-900">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Dashboard */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Panel Kendali Administrator</h1>
            <p className="text-sm text-slate-500">
              Atur identitas sekolah, halaman beranda, akun guru/siswa, informasi, dan program.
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
            onClick={() => setActiveTab("home_settings")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium ${
              activeTab === "home_settings"
                ? "bg-blue-600 text-white"
                : "bg-white border text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Home className="w-4 h-4" /> Beranda & Profil Sekolah
          </button>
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
            onClick={() => setActiveTab("informasi")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium ${
              activeTab === "informasi"
                ? "bg-blue-600 text-white"
                : "bg-white border text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Newspaper className="w-4 h-4" /> Berita, Agenda & Mading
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

        {/* KONTEN TAB 0: PENGATURAN BERANDA */}
        {activeTab === "home_settings" && (
          <form
            onSubmit={handleSaveHomeSettings}
            className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 space-y-6"
          >
            <div className="flex flex-wrap justify-between items-center gap-3 border-b pb-4">
              <div>
                <h2 className="font-bold text-lg text-slate-900">
                  Pengaturan Halaman Beranda & Identitas Sekolah
                </h2>
                <p className="text-xs text-slate-500">
                  Perubahan di sini akan langsung tampil pada halaman depan (Beranda) dan Header.
                </p>
              </div>
              <button
                type="submit"
                disabled={uploadingAsset}
                className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {uploadingAsset ? "Mengunggah Foto..." : "Simpan Perubahan Beranda"}
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-800">1. Identitas & Logo Sekolah</h3>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Nama Sekolah</label>
                  <input
                    type="text"
                    required
                    value={homeForm.nama_sekolah}
                    onChange={(e) => setHomeForm({ ...homeForm, nama_sekolah: e.target.value })}
                    className="w-full border rounded-lg p-2.5 text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Tagline / Slogan</label>
                  <input
                    type="text"
                    value={homeForm.tagline}
                    onChange={(e) => setHomeForm({ ...homeForm, tagline: e.target.value })}
                    className="w-full border rounded-lg p-2.5 text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Logo Sekolah
                  </label>
                  <div className="flex items-center gap-3">
                    {homeForm.logo_url && (
                      <img
                        src={homeForm.logo_url}
                        alt="Preview Logo"
                        className="w-12 h-12 rounded-xl border object-contain p-1"
                      />
                    )}
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border bg-slate-50 hover:bg-slate-100 text-xs font-semibold">
                      <Upload className="w-3.5 h-3.5" /> Pilih File Logo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUploadSchoolImage(e, "logo_url")}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-800">2. Banner & Foto Utama Beranda</h3>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Judul Utama Banner</label>
                  <input
                    type="text"
                    value={homeForm.hero_judul}
                    onChange={(e) => setHomeForm({ ...homeForm, hero_judul: e.target.value })}
                    className="w-full border rounded-lg p-2.5 text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Deskripsi Singkat Banner</label>
                  <textarea
                    rows={2}
                    value={homeForm.hero_subjudul}
                    onChange={(e) => setHomeForm({ ...homeForm, hero_subjudul: e.target.value })}
                    className="w-full border rounded-lg p-2.5 text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Foto Gedung / Kegiatan Utama Sekolah
                  </label>
                  <div className="flex items-center gap-3">
                    {homeForm.hero_image_url && (
                      <img
                        src={homeForm.hero_image_url}
                        alt="Preview Hero"
                        className="w-20 h-12 rounded-lg border object-cover"
                      />
                    )}
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border bg-slate-50 hover:bg-slate-100 text-xs font-semibold">
                      <Upload className="w-3.5 h-3.5" /> Unggah Foto Utama
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUploadSchoolImage(e, "hero_image_url")}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 pt-4 border-t">
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-800">3. Sambutan Kepala Sekolah</h3>
                <input
                  type="text"
                  placeholder="Nama Kepala Sekolah"
                  value={homeForm.nama_kepsek}
                  onChange={(e) => setHomeForm({ ...homeForm, nama_kepsek: e.target.value })}
                  className="w-full border rounded-lg p-2.5 text-sm"
                />
                <textarea
                  rows={4}
                  placeholder="Isi Sambutan"
                  value={homeForm.sambutan_kepsek}
                  onChange={(e) =>
                    setHomeForm({ ...homeForm, sambutan_kepsek: e.target.value })
                  }
                  className="w-full border rounded-lg p-2.5 text-sm"
                />
              </div>

              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-800">4. Visi & Misi Sekolah</h3>
                <textarea
                  rows={2}
                  placeholder="Visi Sekolah"
                  value={homeForm.visi}
                  onChange={(e) => setHomeForm({ ...homeForm, visi: e.target.value })}
                  className="w-full border rounded-lg p-2.5 text-sm"
                />
                <textarea
                  rows={3}
                  placeholder="Misi Sekolah"
                  value={homeForm.misi}
                  onChange={(e) => setHomeForm({ ...homeForm, misi: e.target.value })}
                  className="w-full border rounded-lg p-2.5 text-sm"
                />
              </div>
            </div>

            <div className="pt-4 border-t space-y-3">
              <h3 className="font-bold text-sm text-slate-800">
                5. Informasi Kontak & Tautan Sosial Media Sekolah
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Alamat Lengkap Sekolah"
                  value={homeForm.alamat}
                  onChange={(e) => setHomeForm({ ...homeForm, alamat: e.target.value })}
                  className="border rounded-lg p-2.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="Nomor Telepon Sekolah"
                  value={homeForm.telepon}
                  onChange={(e) => setHomeForm({ ...homeForm, telepon: e.target.value })}
                  className="border rounded-lg p-2.5 text-sm"
                />
                <input
                  type="email"
                  placeholder="Email Resmi Sekolah"
                  value={homeForm.email_sekolah}
                  onChange={(e) => setHomeForm({ ...homeForm, email_sekolah: e.target.value })}
                  className="border rounded-lg p-2.5 text-sm"
                />
                <input
                  type="url"
                  placeholder="Link Instagram Sekolah (https://...)"
                  value={homeForm.instagram_url}
                  onChange={(e) => setHomeForm({ ...homeForm, instagram_url: e.target.value })}
                  className="border rounded-lg p-2.5 text-sm"
                />
                <input
                  type="url"
                  placeholder="Link YouTube Sekolah (https://...)"
                  value={homeForm.youtube_url}
                  onChange={(e) => setHomeForm({ ...homeForm, youtube_url: e.target.value })}
                  className="border rounded-lg p-2.5 text-sm"
                />
              </div>
            </div>

            <div className="pt-4 border-t space-y-3">
              <h3 className="font-bold text-sm text-slate-800">
                6. Galeri Foto Kegiatan & Promosi Beranda (Maks. 3 Foto)
              </h3>
              <div className="grid md:grid-cols-3 gap-4">
                {[1, 2, 3].map((num) => {
                  const imgKey = `promo_image_${num}` as
                    | "promo_image_1"
                    | "promo_image_2"
                    | "promo_image_3";
                  const titleKey = `promo_judul_${num}` as
                    | "promo_judul_1"
                    | "promo_judul_2"
                    | "promo_judul_3";
                  return (
                    <div key={num} className="border rounded-xl p-3.5 space-y-2.5 bg-slate-50">
                      <span className="text-xs font-bold text-slate-700">
                        Foto Kegiatan #{num}
                      </span>
                      {homeForm[imgKey] && (
                        <img
                          src={homeForm[imgKey]}
                          alt={`Promo ${num}`}
                          className="w-full h-28 object-cover rounded-lg border"
                        />
                      )}
                      <input
                        type="text"
                        placeholder={`Judul Foto Kegiatan #${num}`}
                        value={homeForm[titleKey]}
                        onChange={(e) =>
                          setHomeForm({ ...homeForm, [titleKey]: e.target.value })
                        }
                        className="w-full border rounded-lg p-2 text-xs bg-white"
                      />
                      <label className="cursor-pointer w-full justify-center inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border bg-white hover:bg-slate-100 text-xs font-semibold">
                        <Upload className="w-3.5 h-3.5" /> Unggah Foto #{num}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadSchoolImage(e, imgKey)}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          </form>
        )}

        {/* KONTEN TAB 1: KELOLA GURU & SISWA (FORM + TABEL DAFTAR AKUN & PASSWORD) */}
        {activeTab === "users" && (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Kolom Kiri: Form Tambah / Edit Akun */}
            <form
              onSubmit={handleSaveUser}
              className="bg-white p-6 rounded-2xl border space-y-6"
            />
          </div>
        )}
      </div>
    </div>
  );
}