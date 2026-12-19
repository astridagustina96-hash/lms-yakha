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
  Plus,
  X,
  Check,
  FileSpreadsheet,
  Download,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import * as XLSX from "xlsx";

const DEFAULT_ROMBEL_LIST = [
  "VII A",
  "VII B",
  "VII C",
  "VIII A",
  "VIII B",
  "VIII C",
  "IX A",
  "IX B",
  "IX C",
];

// Helper otomatis memangkas foto ke rasio 4:6 (Portrait: 800x1200 px) sebelum upload
const cropImageTo4x6 = (file: File): Promise<File> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      const targetRatio = 4 / 6; // Ubah ke 6 / 4 jika ingin Landscape
      const sourceWidth = img.width;
      const sourceHeight = img.height;
      const sourceRatio = sourceWidth / sourceHeight;

      let sx = 0;
      let sy = 0;
      let sWidth = sourceWidth;
      let sHeight = sourceHeight;

      if (sourceRatio > targetRatio) {
        sWidth = sourceHeight * targetRatio;
        sx = (sourceWidth - sWidth) / 2;
      } else {
        sHeight = sourceWidth / targetRatio;
        sy = (sourceHeight - sHeight) / 2;
      }

      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 1200; // Rasio tepat 4:6
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        reject(new Error("Canvas tidak didukung browser."));
        return;
      }

      ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Gagal memproses gambar."));
            return;
          }
          const croppedFile = new File(
            [blob],
            file.name.replace(/\.[^/.]+$/, "") + "_4x6.jpg",
            { type: "image/jpeg" }
          );
          resolve(croppedFile);
        },
        "image/jpeg",
        0.9
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Gagal membaca file gambar."));
    };

    img.src = objectUrl;
  });
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "home_settings" | "users" | "school_data" | "informasi" | "program_task"
  >("home_settings");
  const [profiles, setProfiles] = useState<any[]>([]);
  const [schoolData, setSchoolData] = useState<any[]>([]);
  const [informasiList, setInformasiList] = useState<any[]>([]);
  const [programTasks, setProgramTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingAsset, setUploadingAsset] = useState(false);

  const [rombelList, setRombelList] = useState<string[]>(DEFAULT_ROMBEL_LIST);
  const [newRombelInput, setNewRombelInput] = useState("");
  const [savingRombel, setSavingRombel] = useState(false);
  const [importingExcel, setImportingExcel] = useState(false);
  const [importProgress, setImportProgress] = useState("");

  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<"all" | "guru" | "siswa">("all");
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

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

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userForm, setUserForm] = useState({
    password: "",
    nis_nip: "",
    full_name: "",
    role: "siswa",
    rombel: "",
    mata_pelajaran: "",
    rombel_diampu: [] as string[],
    prestasi: "",
  });

  const [editingSchoolId, setEditingSchoolId] = useState<number | null>(null);
  const [schoolForm, setSchoolForm] = useState({
    kategori: "ekstrakurikuler",
    judul: "",
    deskripsi: "",
    tahun_lulus: "",
    gambar_url: "",
  });

  const [infoForm, setInfoForm] = useState({
    kategori: "Pengumuman",
    judul: "",
    konten: "",
    galeri_foto: [] as string[],
  });

  const [programTaskForm, setProgramTaskForm] = useState({
    sub_program: "Program Literasi",
    judul: "",
    deskripsi: "",
  });

  useEffect(() => {
    const checkAdminAndFetch = async () => {
      try {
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

        if (String(me?.role || "").toLowerCase() !== "admin") {
          alert("Akses ditolak. Halaman ini khusus Admin.");
          router.push("/");
          return;
        }

        await refreshData();
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    checkAdminAndFetch();
  }, [router]);

  const refreshData = async () => {
    const [pRes, sRes, settingsRes, infoRes, taskRes] = await Promise.all([
      supabase.from("profiles").select("*"),
      supabase.from("school_data").select("*").order("id", { ascending: false }),
      supabase.from("school_settings").select("*").eq("id", 1).single(),
      supabase.from("informasi").select("*").order("id", { ascending: false }),
      supabase
        .from("assignments")
        .select("*")
        .eq("tipe_tugas", "program_sekolah")
        .order("id", { ascending: false }),
    ]);

    setProfiles(Array.isArray(pRes.data) ? pRes.data : []);
    setSchoolData(Array.isArray(sRes.data) ? sRes.data : []);
    setInformasiList(Array.isArray(infoRes.data) ? infoRes.data : []);
    setProgramTasks(Array.isArray(taskRes.data) ? taskRes.data : []);

    const settingsData = settingsRes.data;
    if (settingsData) {
      if (Array.isArray(settingsData.daftar_rombel) && settingsData.daftar_rombel.length > 0) {
        setRombelList(settingsData.daftar_rombel);
      }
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

  const getAutoProgramColor = (subProgram: string) => {
    if (subProgram === "Tugas Kokurikuler") return "emerald";
    if (subProgram === "Program Unggulan") return "purple";
    return "amber";
  };

  const saveMasterRombel = async (updatedList: string[]) => {
    setSavingRombel(true);
    setRombelList(updatedList);
    const { error } = await supabase
      .from("school_settings")
      .update({ daftar_rombel: updatedList })
      .eq("id", 1);

    if (error) {
      alert("Gagal menyimpan daftar rombel: " + error.message);
    }
    setSavingRombel(false);
  };

  const handleAddRombelItem = async () => {
    const clean = newRombelInput.trim().toUpperCase();
    if (!clean) return;
    if (rombelList.includes(clean)) {
      alert(`Rombel "${clean}" sudah ada di daftar.`);
      return;
    }
    const updated = [...rombelList, clean];
    setNewRombelInput("");
    await saveMasterRombel(updated);
  };

  const handleRemoveRombelItem = async (target: string) => {
    if (!confirm(`Hapus kelas "${target}" dari pilihan rombel?`)) return;
    const updated = rombelList.filter((r) => r !== target);
    await saveMasterRombel(updated);
  };

  const toggleGuruRombel = (kelas: string) => {
    setUserForm((prev) => {
      const exists = prev.rombel_diampu.includes(kelas);
      return {
        ...prev,
        rombel_diampu: exists
          ? prev.rombel_diampu.filter((k) => k !== kelas)
          : [...prev.rombel_diampu, kelas],
      };
    });
  };

  const handleUploadSchoolImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: "logo_url" | "hero_image_url" | "promo_image_1" | "promo_image_2" | "promo_image_3"
  ) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setUploadingAsset(true);
    try {
      // Pangkas 4:6 otomatis kecuali logo sekolah
      const file = field === "logo_url" ? rawFile : await cropImageTo4x6(rawFile);
      const fileName = `${field}_${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from("school-assets")
        .upload(fileName, file, { upsert: true });

      if (uploadError) {
        alert("Gagal mengunggah gambar: " + uploadError.message);
        return;
      }

      const { data: publicData } = supabase.storage
        .from("school-assets")
        .getPublicUrl(fileName);

      setHomeForm((prev) => ({ ...prev, [field]: publicData.publicUrl }));
    } catch (err: any) {
      alert("Gagal memproses gambar: " + err.message);
    } finally {
      setUploadingAsset(false);
    }
  };

  const handleUploadSchoolDataImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setUploadingAsset(true);
    try {
      const file = await cropImageTo4x6(rawFile);
      const fileName = `schooldata_${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from("school-assets")
        .upload(fileName, file, { upsert: true });

      if (uploadError) {
        alert("Gagal mengunggah foto dokumentasi: " + uploadError.message);
        return;
      }

      const { data: publicData } = supabase.storage
        .from("school-assets")
        .getPublicUrl(fileName);

      setSchoolForm((prev) => ({ ...prev, gambar_url: publicData.publicUrl }));
    } catch (err: any) {
      alert("Gagal memproses gambar: " + err.message);
    } finally {
      setUploadingAsset(false);
    }
  };

  const handleUploadMadingPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingAsset(true);
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = await cropImageTo4x6(files[i]);
        const fileName = `mading_${Date.now()}_${i}.jpg`;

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
    } catch (err: any) {
      alert("Gagal memproses foto mading: " + err.message);
    } finally {
      setUploadingAsset(false);
    }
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
        daftar_rombel: rombelList,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (!error) {
      alert("Tampilan Beranda, Logo, dan Daftar Rombel berhasil diperbarui!");
    } else {
      alert("Gagal menyimpan pengaturan beranda: " + error.message);
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();

    if (userForm.role === "siswa" && !userForm.rombel.trim()) {
      alert("Silakan pilih salah satu Rombel / Kelas untuk siswa.");
      return;
    }

    const rombelArray = userForm.rombel_diampu;
    const rombelCommaText = rombelArray.join(", ");

    if (editingUserId) {
      const res = await fetch("/api/admin/update-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingUserId,
          ...userForm,
          rombel_diampu: rombelCommaText,
        }),
      }).catch(() => null);

      const updatePayload: any = {
        nis_nip: userForm.nis_nip.trim(),
        full_name: userForm.full_name.trim(),
        role: userForm.role,
        rombel: userForm.role === "siswa" ? userForm.rombel.trim() : null,
        mata_pelajaran: userForm.role === "guru" ? userForm.mata_pelajaran.trim() : null,
        rombel_diampu: userForm.role === "guru" ? rombelArray : null,
        prestasi: userForm.prestasi.trim() || null,
      };

      if (userForm.password.trim()) {
        updatePayload.password = userForm.password.trim();
      }

      const { error: dbError } = await supabase
        .from("profiles")
        .update(updatePayload)
        .eq("id", editingUserId);

      if (!dbError) {
        alert("Data guru/siswa berhasil diperbarui secara permanen!");
        setEditingUserId(null);
        resetUserForm();
        await refreshData();
      } else {
        const result = res ? await res.json().catch(() => ({})) : {};
        alert("Gagal memperbarui data: " + (dbError.message || result.error || "Terjadi kesalahan"));
      }
    } else {
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...userForm,
          rombel_diampu: rombelCommaText,
        }),
      });

      const rawText = await res.text();
      let result: any = {};
      try {
        result = rawText ? JSON.parse(rawText) : {};
      } catch {
        result = { error: `Status HTTP ${res.status}` };
      }

      if (res.ok) {
        if (userForm.nis_nip.trim()) {
          const patchData: any = {};
          if (userForm.password.trim()) patchData.password = userForm.password.trim();
          if (userForm.role === "guru") patchData.rombel_diampu = rombelArray;
          if (Object.keys(patchData).length > 0) {
            await supabase
              .from("profiles")
              .update(patchData)
              .eq("nis_nip", userForm.nis_nip.trim());
          }
        }
        alert("Akun Guru/Siswa berhasil dibuat dan disimpan ke database!");
        resetUserForm();
        await refreshData();
      } else {
        alert("Gagal membuat akun: " + (result.error || "Terjadi kesalahan"));
      }
    }
  };

  // 1. Download Template Excel untuk Impor Massal Siswa
  const handleDownloadStudentTemplate = () => {
    const templateRows = [
      {
        NIS: "20262001",
        NAMA_LENGKAP: "Contoh Siswa Pertama",
        PASSWORD: "123456",
        ROMBEL: rombelList[0] || "VII A",
        PRESTASI: "",
      },
      {
        NIS: "20262002",
        NAMA_LENGKAP: "Contoh Siswa Kedua",
        PASSWORD: "123456",
        ROMBEL: rombelList[1] || "VII B",
        PRESTASI: "Juara 1 Olimpiade",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Siswa");
    XLSX.writeFile(workbook, "Template_Import_Siswa.xlsx");
  };

  // 2. Proses file Excel (.xlsx / .csv) secara Batch (5 sekaligus) + progres
  const handleImportStudentsExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportingExcel(true);
    setImportProgress("Membaca file...");
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: "" });

      if (rows.length === 0) {
        alert("File Excel kosong atau format tidak terbaca.");
        return;
      }

      const validRows = rows.map((row) => ({
        nis_nip: String(row.NIS || row.nis || row.nis_nip || row.NIS_NIP || row.ID || "").trim(),
        full_name: String(
          row.NAMA_LENGKAP || row["NAMA LENGKAP"] || row.NAMA || row.full_name || ""
        ).trim(),
        password: String(row.PASSWORD || row.password || row.SANDI || "123456").trim() || "123456",
        rombel: String(row.ROMBEL || row.KELAS || row.rombel || row.kelas || "")
          .trim()
          .toUpperCase(),
        prestasi: String(row.PRESTASI || row.prestasi || "").trim(),
      }));

      let successCount = 0;
      let doneCount = 0;
      const failedList: string[] = [];
      const BATCH_SIZE = 5;

      for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
        const batch = validRows.slice(i, i + BATCH_SIZE);

        await Promise.all(
          batch.map(async (item) => {
            if (!item.nis_nip || !item.full_name || !item.rombel) {
              failedList.push(
                `${item.full_name || item.nis_nip || "Baris kosong"} (NIS/Nama/Rombel kosong)`
              );
              doneCount++;
              setImportProgress(`${doneCount}/${validRows.length}`);
              return;
            }

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 15000);

            try {
              const res = await fetch("/api/admin/create-user", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                signal: controller.signal,
                body: JSON.stringify({
                  role: "siswa",
                  nis_nip: item.nis_nip,
                  full_name: item.full_name,
                  password: item.password,
                  rombel: item.rombel,
                  mata_pelajaran: "",
                  rombel_diampu: "",
                  prestasi: item.prestasi,
                }),
              });

              if (res.ok) {
                await supabase
                  .from("profiles")
                  .update({ password: item.password, rombel: item.rombel })
                  .eq("nis_nip", item.nis_nip);
                successCount++;
              } else {
                const errData = await res.json().catch(() => ({}));
                failedList.push(
                  `${item.full_name} (${item.nis_nip}): ${errData.error || "Gagal/Duplikat"}`
                );
              }
            } catch (err: any) {
              failedList.push(
                `${item.full_name} (${item.nis_nip}): ${
                  err?.name === "AbortError" ? "Timeout" : "Koneksi gagal"
                }`
              );
            } finally {
              clearTimeout(timeoutId);
              doneCount++;
              setImportProgress(`${doneCount}/${validRows.length}`);
            }
          })
        );
      }

      await refreshData();

      if (failedList.length === 0) {
        alert(`Berhasil! Seluruh ${successCount} akun siswa telah diimpor ke database.`);
      } else {
        alert(
          `Selesai: ${successCount} siswa berhasil diimpor, ${failedList.length} gagal.\n\nDetail gagal:\n${failedList
            .slice(0, 5)
            .join("\n")}${failedList.length > 5 ? "\n..." : ""}`
        );
      }
    } catch (err: any) {
      alert("Gagal membaca file Excel: " + (err?.message || "Format tidak didukung"));
    } finally {
      setImportingExcel(false);
      setImportProgress("");
      e.target.value = "";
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
      rombel_diampu: [],
      prestasi: "",
    });
  };

  const startEditUser = (user: any) => {
    setEditingUserId(String(user.id));
    const parsedRombelDiampu = Array.isArray(user.rombel_diampu)
      ? user.rombel_diampu.map((r: any) => String(r).trim()).filter(Boolean)
      : String(user.rombel_diampu || "")
          .split(",")
          .map((r) => r.trim())
          .filter(Boolean);

    setUserForm({
      password: String(user.password || ""),
      nis_nip: String(user.nis_nip || ""),
      full_name: String(user.full_name || ""),
      role: String(user.role || "siswa").toLowerCase(),
      rombel: String(user.rombel || ""),
      mata_pelajaran: String(user.mata_pelajaran || ""),
      rombel_diampu: parsedRombelDiampu,
      prestasi: String(user.prestasi || ""),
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
    const autoColor = getAutoProgramColor(programTaskForm.sub_program);

    const { error } = await supabase.from("assignments").insert({
      judul: programTaskForm.judul,
      deskripsi: programTaskForm.deskripsi,
      tipe_tugas: "program_sekolah",
      sub_program: programTaskForm.sub_program,
      format_tugas: "esai_gambar",
      tema_warna: autoColor,
    });

    if (!error) {
      alert(`Tugas ${programTaskForm.sub_program} berhasil diterbitkan!`);
      setProgramTaskForm({
        sub_program: "Program Literasi",
        judul: "",
        deskripsi: "",
      });
      await refreshData();
    } else {
      alert("Gagal menerbitkan tugas program: " + error.message);
    }
  };

  const handleDeleteProgramTask = async (id: string | number) => {
    if (!confirm("Hapus tugas program sekolah ini secara permanen?")) return;
    await supabase.from("assignments").delete().eq("id", id);
    await refreshData();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const filteredUsers = (profiles || []).filter((u) => {
    if (!u) return false;
    const roleLower = String(u.role || "").toLowerCase().trim();
    if (roleLower === "admin") return false;
    if (userRoleFilter !== "all" && roleLower !== userRoleFilter) return false;
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      String(u.full_name || "").toLowerCase().includes(q) ||
      String(u.nis_nip || "").toLowerCase().includes(q) ||
      String(u.rombel || "").toLowerCase().includes(q) ||
      String(u.mata_pelajaran || "").toLowerCase().includes(q)
    );
  });

  if (loading) return <div className="p-10 text-center text-sm">Memuat Dashboard Admin...</div>;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 text-slate-900">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Panel Kendali Administrator</h1>
            <p className="text-sm text-slate-500">
              Atur identitas sekolah, halaman beranda, akun guru/siswa, informasi, dan program.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 text-red-700 text-sm font-medium hover:bg-red-100"
          >
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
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
            type="button"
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
            type="button"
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
            type="button"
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
            type="button"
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
                    Foto Gedung / Kegiatan Utama Sekolah (Otomatis 4:6)
                  </label>
                  <div className="flex items-center gap-3">
                    {homeForm.hero_image_url && (
                      <img
                        src={homeForm.hero_image_url}
                        alt="Preview Hero"
                        className="w-16 h-24 rounded-lg border object-cover"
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
                6. Galeri Foto Kegiatan & Promosi Beranda (Otomatis 4:6, Maks. 3 Foto)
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
                          className="w-full h-40 object-contain bg-white rounded-lg border"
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

        {activeTab === "users" && (
          <div className="space-y-6">
            {/* Bar Pengelola Daftar Rombel Sekolah */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-sm text-slate-900">
                    Daftar Kelas / Rombel Sekolah ({rombelList.length} Kelas)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tambahkan daftar rombel di sini agar saat input Guru & Siswa cukup klik pilih
                    kelasnya saja tanpa mengetik manual.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Tambah Rombel (misal: VII D)"
                    value={newRombelInput}
                    onChange={(e) => setNewRombelInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddRombelItem();
                      }
                    }}
                    className="border rounded-lg px-3 py-1.5 text-xs w-44"
                  />
                  <button
                    type="button"
                    disabled={savingRombel}
                    onClick={handleAddRombelItem}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {rombelList.map((kelas) => (
                  <span
                    key={kelas}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-200"
                  >
                    {kelas}
                    <button
                      type="button"
                      onClick={() => handleRemoveRombelItem(kelas)}
                      title={`Hapus ${kelas}`}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Bar Impor Massal Data Siswa dari Excel */}
            <div className="bg-emerald-50/70 p-5 rounded-2xl border border-emerald-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-600 text-white shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-sm text-emerald-950">
                    Impor Data Siswa Massal (Excel / CSV)
                  </h2>
                  <p className="text-xs text-emerald-800/80">
                    Masukkan banyak siswa sekaligus menggunakan file Excel dengan kolom:{" "}
                    <span className="font-mono font-semibold">
                      NIS, NAMA_LENGKAP, PASSWORD, ROMBEL
                    </span>
                    .
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadStudentTemplate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition"
                >
                  <Download className="w-3.5 h-3.5" /> Download Template
                </button>

                <label
                  className={`cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition ${
                    importingExcel ? "opacity-60 pointer-events-none" : ""
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {importingExcel ? `Mengimpor ${importProgress || "..."}` : "Upload File Excel"}
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    disabled={importingExcel}
                    className="hidden"
                    onChange={handleImportStudentsExcel}
                  />
                </label>
              </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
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

                <input
                  type="text"
                  placeholder={userForm.role === "guru" ? "ID / NIP Guru" : "ID / NIS Siswa"}
                  required
                  value={userForm.nis_nip}
                  onChange={(e) => setUserForm({ ...userForm, nis_nip: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm"
                />

                <input
                  type="text"
                  placeholder="Nama Lengkap"
                  required
                  value={userForm.full_name}
                  onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm"
                />

                <input
                  type="text"
                  placeholder={
                    editingUserId
                      ? "Password Baru (kosongkan jika tidak diubah)"
                      : "Password Login (min. 6 karakter)"
                  }
                  required={!editingUserId}
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm"
                />

                {userForm.role === "siswa" ? (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 block">
                      Pilih Rombel / Kelas Siswa{" "}
                      {userForm.rombel && (
                        <span className="text-blue-600 font-bold">({userForm.rombel})</span>
                      )}
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 p-2.5 border rounded-xl bg-slate-50 max-h-44 overflow-y-auto">
                      {rombelList.map((kelas) => {
                        const isSelected = userForm.rombel === kelas;
                        return (
                          <button
                            key={kelas}
                            type="button"
                            onClick={() => setUserForm({ ...userForm, rombel: kelas })}
                            className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold border transition ${
                              isSelected
                                ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                                : "bg-white text-slate-700 border-slate-200 hover:bg-blue-50"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 shrink-0" />}
                            <span>{kelas}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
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

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-600">
                          Klik Rombel yang Diampu ({userForm.rombel_diampu.length} dipilih)
                        </label>
                        {userForm.rombel_diampu.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setUserForm({ ...userForm, rombel_diampu: [] })}
                            className="text-[11px] text-red-600 hover:underline"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 p-2.5 border rounded-xl bg-slate-50 max-h-44 overflow-y-auto">
                        {rombelList.map((kelas) => {
                          const isChecked = userForm.rombel_diampu.includes(kelas);
                          return (
                            <button
                              key={kelas}
                              type="button"
                              onClick={() => toggleGuruRombel(kelas)}
                              className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold border transition ${
                                isChecked
                                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                                  : "bg-white text-slate-700 border-slate-200 hover:bg-emerald-50"
                              }`}
                            >
                              {isChecked && <Check className="w-3 h-3 shrink-0" />}
                              <span>{kelas}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                <textarea
                  rows={2}
                  placeholder="Catatan Prestasi / Motto (opsional)"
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

              <div className="lg:col-span-2 bg-white p-6 rounded-2xl border space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-3 border-b pb-3">
                  <div>
                    <h2 className="font-bold text-lg text-slate-900">
                      Daftar Akun Guru & Siswa ({filteredUsers.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Klik ikon mata untuk melihat password, atau ikon pensil untuk mengedit akun.
                    </p>
                  </div>

                  <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
                    {(
                      [
                        { id: "all", label: "Semua" },
                        { id: "guru", label: "Guru" },
                        { id: "siswa", label: "Siswa" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setUserRoleFilter(f.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          userRoleFilter === f.id
                            ? "bg-white text-blue-600 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari berdasarkan nama, ID/NIS/NIP, kelas, atau mata pelajaran..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full border rounded-xl pl-9 pr-3 py-2 text-sm"
                  />
                </div>

                {filteredUsers.length === 0 ? (
                  <div className="text-center py-10 text-sm text-slate-500 border border-dashed rounded-xl">
                    Belum ada data guru atau siswa yang sesuai.
                  </div>
                ) : (
                  <div className="overflow-x-auto border rounded-xl">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b text-xs uppercase text-slate-600">
                          <th className="py-3 px-3.5">ID / NIS / NIP</th>
                          <th className="py-3 px-3.5">Nama & Keterangan</th>
                          <th className="py-3 px-3.5">Peran</th>
                          <th className="py-3 px-3.5">Password</th>
                          <th className="py-3 px-3.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {filteredUsers.map((u, idx) => {
                          const uid = String(u.id || idx);
                          const isShown = !!visiblePasswords[uid];
                          const isGuru = String(u.role || "").toLowerCase().trim() === "guru";
                          const rombelText = Array.isArray(u.rombel_diampu)
                            ? u.rombel_diampu.join(", ")
                            : String(u.rombel_diampu || "");

                          return (
                            <tr key={uid} className="hover:bg-slate-50/80">
                              <td className="py-3 px-3.5 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                                {u.nis_nip || "-"}
                              </td>
                              <td className="py-3 px-3.5">
                                <div className="font-semibold text-slate-900">
                                  {u.full_name || "-"}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {isGuru
                                    ? `Mapel: ${u.mata_pelajaran || "-"}${
                                        rombelText ? ` • Kelas: ${rombelText}` : ""
                                      }`
                                    : `Kelas / Rombel: ${u.rombel || "-"}`}
                                </div>
                              </td>
                              <td className="py-3 px-3.5 whitespace-nowrap">
                                <span
                                  className={`text-[11px] font-bold uppercase px-2.5 py-1 rounded-full ${
                                    isGuru
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-blue-50 text-blue-700"
                                  }`}
                                >
                                  {u.role || "siswa"}
                                </span>
                              </td>
                              <td className="py-3 px-3.5 whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-xs bg-slate-100 px-2 py-1 rounded text-slate-800">
                                    {u.password
                                      ? isShown
                                        ? String(u.password)
                                        : "••••••••"
                                      : "(Klik Edit utk set)"}
                                  </span>
                                  {u.password && (
                                    <button
                                      type="button"
                                      onClick={() => toggleShowPassword(uid)}
                                      title={isShown ? "Sembunyikan Password" : "Lihat Password"}
                                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                                    >
                                      {isShown ? (
                                        <EyeOff className="w-3.5 h-3.5" />
                                      ) : (
                                        <Eye className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-3.5 text-right whitespace-nowrap">
                                <div className="inline-flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => startEditUser(u)}
                                    title="Edit Data & Password"
                                    className="p-2 bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteUser(u)}
                                    title="Hapus Akun"
                                    className="p-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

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

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-600 block">
                  Foto Dokumentasi (Otomatis 4:6, Opsional)
                </label>
                {schoolForm.gambar_url && (
                  <img
                    src={schoolForm.gambar_url}
                    alt="Preview Dokumentasi"
                    className="w-full h-44 object-contain bg-slate-50 rounded-xl border"
                  />
                )}
                <label className="cursor-pointer w-full justify-center inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border bg-slate-50 hover:bg-slate-100 text-xs font-semibold">
                  <Upload className="w-4 h-4 text-blue-600" />
                  {uploadingAsset ? "Sedang Mengunggah Foto..." : "Pilih File Foto Dokumentasi"}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingAsset}
                    className="hidden"
                    onChange={handleUploadSchoolDataImage}
                  />
                </label>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={uploadingAsset}
                  className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
                >
                  {editingSchoolId ? "Simpan Perubahan" : "Tambahkan ke Direktori"}
                </button>
                {editingSchoolId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSchoolId(null);
                      setSchoolForm({
                        kategori: "ekstrakurikuler",
                        judul: "",
                        deskripsi: "",
                        tahun_lulus: "",
                        gambar_url: "",
                      });
                    }}
                    className="px-3 py-2 bg-slate-200 rounded-xl text-xs font-medium"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border space-y-3">
              <h2 className="font-bold text-lg text-slate-900">Daftar Data Publik Sekolah</h2>
              {schoolData.map((item) => (
                <div
                  key={item.id}
                  className="border rounded-xl p-4 flex justify-between items-start gap-4"
                >
                  <div className="flex gap-3.5 items-start">
                    {item.gambar_url && (
                      <img
                        src={item.gambar_url}
                        alt={item.judul}
                        className="w-20 h-28 rounded-lg object-contain bg-slate-50 border shrink-0"
                      />
                    )}
                    <div>
                      <span className="text-[11px] uppercase font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                        {item.kategori} {item.tahun_lulus && `• ${item.tahun_lulus}`}
                      </span>
                      <h3 className="font-bold text-slate-900 mt-1">{item.judul}</h3>
                      <p className="text-xs text-slate-600 mt-1">{item.deskripsi}</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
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
                      type="button"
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

        {activeTab === "informasi" && (
          <div className="grid lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleSaveInformasi}
              className="bg-white p-6 rounded-2xl border space-y-3.5 h-fit"
            >
              <h2 className="font-bold text-lg text-slate-900">
                Terbitkan Informasi / Mading
              </h2>

              <div>
                <label className="text-xs font-semibold text-slate-600">Kategori</label>
                <select
                  value={infoForm.kategori}
                  onChange={(e) => setInfoForm({ ...infoForm, kategori: e.target.value })}
                  className="w-full border rounded-lg p-2.5 text-sm mt-1 bg-white"
                >
                  <option value="Pengumuman">Pengumuman Sekolah</option>
                  <option value="Berita">Berita Sekolah</option>
                  <option value="Agenda">Agenda Kegiatan</option>
                  <option value="Mading">Majalah Sekolah (Mading Bergulir)</option>
                </select>
              </div>

              <input
                type="text"
                placeholder="Judul Informasi atau Edisi Mading"
                required
                value={infoForm.judul}
                onChange={(e) => setInfoForm({ ...infoForm, judul: e.target.value })}
                className="w-full border rounded-lg p-2.5 text-sm"
              />

              <textarea
                rows={4}
                placeholder="Isi berita, pengumuman, atau deskripsi edisi mading..."
                required
                value={infoForm.konten}
                onChange={(e) => setInfoForm({ ...infoForm, konten: e.target.value })}
                className="w-full border rounded-lg p-2.5 text-sm"
              />

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-600 block">
                  {infoForm.kategori === "Mading"
                    ? "Unggah Beberapa Foto Mading (Otomatis 4:6)"
                    : "Foto Pendukung (Otomatis 4:6, Opsional)"}
                </label>

                {infoForm.galeri_foto.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {infoForm.galeri_foto.map((url, idx) => (
                      <img
                        key={idx}
                        src={url}
                        alt={`Slide ${idx + 1}`}
                        className="w-full h-24 object-contain bg-slate-50 rounded-lg border"
                      />
                    ))}
                  </div>
                )}

                <label className="cursor-pointer w-full justify-center inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border bg-slate-50 hover:bg-slate-100 text-xs font-semibold">
                  <Upload className="w-4 h-4 text-purple-600" />
                  {uploadingAsset
                    ? "Mengunggah Foto..."
                    : infoForm.kategori === "Mading"
                    ? "Pilih Beberapa Foto Mading"
                    : "Pilih File Foto"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple={infoForm.kategori === "Mading"}
                    disabled={uploadingAsset}
                    className="hidden"
                    onChange={handleUploadMadingPhotos}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={uploadingAsset}
                className="w-full bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
              >
                Terbitkan Sekarang
              </button>
            </form>

            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border space-y-3">
              <h2 className="font-bold text-lg text-slate-900">
                Daftar Informasi & Edisi Mading ({informasiList.length})
              </h2>
              {informasiList.map((item) => (
                <div
                  key={item.id}
                  className="border rounded-xl p-4 flex justify-between items-start gap-4"
                >
                  <div>
                    <span
                      className={`text-[11px] uppercase font-bold px-2 py-0.5 rounded ${
                        item.kategori === "Mading"
                          ? "bg-purple-100 text-purple-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {item.kategori}{" "}
                      {Array.isArray(item.galeri_foto) &&
                        item.galeri_foto.length > 1 &&
                        `• ${item.galeri_foto.length} Foto Bergulir`}
                    </span>
                    <h3 className="font-bold text-slate-900 mt-1">{item.judul}</h3>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{item.konten}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteInformasi(item.id)}
                    className="p-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "program_task" && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border space-y-4 h-fit">
              <h2 className="font-bold text-lg text-slate-900">
                Terbitkan Tugas Program Sekolah
              </h2>
              <p className="text-xs text-slate-500">
                Pilih kategori program dan isi instruksi tugas. Warna tugas akan otomatis
                dibedakan sesuai kategorinya.
              </p>
              <form onSubmit={handleCreateProgramTask} className="space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Kategori Program Sekolah
                  </label>
                  <select
                    value={programTaskForm.sub_program}
                    onChange={(e) =>
                      setProgramTaskForm({ ...programTaskForm, sub_program: e.target.value })
                    }
                    className="w-full border rounded-lg p-2.5 text-sm bg-white font-semibold"
                  >
                    <option value="Program Literasi">Program Literasi</option>
                    <option value="Tugas Kokurikuler">Tugas Kokurikuler</option>
                    <option value="Program Unggulan">Program Unggulan</option>
                  </select>
                </div>

                <input
                  type="text"
                  placeholder="Judul Tugas (contoh: Resume Buku Fiksi Minggu Ini)"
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
                  className={`w-full justify-center text-white px-5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 transition ${
                    programTaskForm.sub_program === "Tugas Kokurikuler"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : programTaskForm.sub_program === "Program Unggulan"
                      ? "bg-purple-600 hover:bg-purple-700"
                      : "bg-amber-600 hover:bg-amber-700"
                  }`}
                >
                  <CheckCircle className="w-4 h-4" /> Terbitkan Tugas Program
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border space-y-3">
              <h2 className="font-bold text-lg text-slate-900">
                Daftar Tugas Program Sekolah ({programTasks.length})
              </h2>
              {programTasks.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-500 border border-dashed rounded-xl">
                  Belum ada tugas program sekolah yang diterbitkan.
                </div>
              ) : (
                programTasks.map((task) => {
                  const kategori = task.sub_program || "Program Literasi";
                  const theme =
                    kategori === "Tugas Kokurikuler"
                      ? {
                          card: "bg-emerald-50/50 border-emerald-200",
                          badge: "bg-emerald-100 text-emerald-800",
                          dot: "bg-emerald-600",
                        }
                      : kategori === "Program Unggulan"
                      ? {
                          card: "bg-purple-50/50 border-purple-200",
                          badge: "bg-purple-100 text-purple-800",
                          dot: "bg-purple-600",
                        }
                      : {
                          card: "bg-amber-50/50 border-amber-200",
                          badge: "bg-amber-100 text-amber-800",
                          dot: "bg-amber-500",
                        };

                  return (
                    <div
                      key={task.id}
                      className={`border rounded-xl p-4 flex justify-between items-start gap-4 transition ${theme.card}`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${theme.dot}`} />
                          <span
                            className={`text-[11px] uppercase font-bold px-2.5 py-0.5 rounded-md ${theme.badge}`}
                          >
                            {kategori}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900 mt-1">{task.judul}</h3>
                        <p className="text-xs text-slate-600 whitespace-pre-line">
                          {task.deskripsi}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteProgramTask(task.id)}
                        title="Hapus Tugas Program"
                        className="p-2 bg-white/80 text-red-600 border border-red-200 rounded-lg hover:bg-red-50 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}