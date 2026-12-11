"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { supabase } from "@/lib/supabase";

const SECTION_INFO: Record<string, { title: string; subtitle: string }> = {
  guru: {
    title: "Direktori Tenaga Pendidik (Guru)",
    subtitle: "Daftar guru pengampu mata pelajaran beserta rekam prestasi.",
  },
  siswa: {
    title: "Direktori Peserta Didik (Siswa Aktif)",
    subtitle: "Data peserta didik aktif berdasarkan kelas dan rombongan belajar.",
  },
  ekstrakurikuler: {
    title: "Kegiatan Ekstrakurikuler Sekolah",
    subtitle: "Wadah pengembangan minat, bakat, dan kreativitas siswa.",
  },
  program: {
    title: "Program Unggulan Sekolah",
    subtitle: "Program akademik dan pembinaan karakter unggulan sekolah.",
  },
  lulusan: {
    title: "Data Lulusan & Alumni",
    subtitle: "Rekam jejak lulusan dan pencapaian alumni sekolah.",
  },
};

function DataSekolahContent() {
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get("tab") || "guru";

  const [searchQuery, setSearchQuery] = useState("");
  const [profiles, setProfiles] = useState<any[]>([]);
  const [schoolItems, setSchoolItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [{ data: pData }, { data: sData }] = await Promise.all([
          supabase.from("profiles").select("*").order("full_name", { ascending: true }),
          supabase.from("school_data").select("*").order("id", { ascending: false }),
        ]);
        setProfiles(pData || []);
        setSchoolItems(sData || []);
      } catch (err) {
        console.error("Gagal memuat data sekolah:", err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const q = searchQuery.toLowerCase().trim();

  const guruList = profiles
    .filter((p) => p.role === "guru")
    .filter(
      (g) =>
        !q ||
        g.full_name?.toLowerCase().includes(q) ||
        g.mata_pelajaran?.toLowerCase().includes(q) ||
        g.nis_nip?.toLowerCase().includes(q)
    );

  const siswaList = profiles
    .filter((p) => p.role === "siswa")
    .filter(
      (s) =>
        !q ||
        s.full_name?.toLowerCase().includes(q) ||
        s.rombel?.toLowerCase().includes(q) ||
        s.nis_nip?.toLowerCase().includes(q)
    );

  const filteredSchoolItems = schoolItems
    .filter((item) => item.kategori === activeCategory)
    .filter(
      (item) =>
        !q ||
        item.judul?.toLowerCase().includes(q) ||
        item.deskripsi?.toLowerCase().includes(q) ||
        item.tahun_lulus?.toLowerCase().includes(q)
    );

  const info = SECTION_INFO[activeCategory] || SECTION_INFO.guru;

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 text-slate-900">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Dinamis Mengikuti Pilihan Dropdown Navbar */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 flex flex-wrap justify-between items-center gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Data Sekolah
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
              {info.title}
            </h1>
            <p className="text-sm text-slate-500">{info.subtitle}</p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Cari nama, kelas, mapel..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-blue-600"
            />
          </div>
        </div>

        {/* Konten Data Sesuai Pilihan Dropdown Atas */}
        {loading ? (
          <div className="text-center py-12 text-sm text-slate-500">Memuat data sekolah...</div>
        ) : (
          <div className="bg-white p-6 rounded-2xl border border-slate-200">
            {activeCategory === "guru" && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {guruList.length === 0 ? (
                  <p className="text-sm text-slate-500 col-span-full text-center py-6">
                    Belum ada data tenaga pendidik yang sesuai.
                  </p>
                ) : (
                  guruList.map((g) => (
                    <div key={g.id} className="border rounded-xl p-4 space-y-1.5">
                      <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-purple-100 text-purple-700">
                        {g.mata_pelajaran || "Guru Mata Pelajaran"}
                      </span>
                      <h3 className="font-bold text-slate-900">{g.full_name}</h3>
                      <p className="text-xs text-slate-500 font-mono">NIP: {g.nis_nip}</p>
                      {g.prestasi && (
                        <p className="text-xs text-emerald-700 bg-emerald-50 p-2 rounded-lg mt-2">
                          Prestasi: {g.prestasi}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {activeCategory === "siswa" && (
              <div className="overflow-x-auto">
                {siswaList.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-6">
                    Belum ada data peserta didik yang sesuai.
                  </p>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b text-xs uppercase text-slate-400">
                        <th className="py-2.5 px-3">NIS</th>
                        <th className="py-2.5 px-3">Nama Siswa</th>
                        <th className="py-2.5 px-3">Kelas / Rombel</th>
                        <th className="py-2.5 px-3">Prestasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {siswaList.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-3 px-3 font-mono text-xs">{s.nis_nip}</td>
                          <td className="py-3 px-3 font-semibold">{s.full_name}</td>
                          <td className="py-3 px-3">
                            <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-blue-50 text-blue-700">
                              {s.rombel || "-"}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-600">{s.prestasi || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {(activeCategory === "ekstrakurikuler" ||
              activeCategory === "program" ||
              activeCategory === "lulusan") && (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredSchoolItems.length === 0 ? (
                  <p className="text-sm text-slate-500 col-span-full text-center py-6">
                    Belum ada data pada kategori ini. Admin dapat menambahkannya melalui Panel
                    Admin.
                  </p>
                ) : (
                  filteredSchoolItems.map((item) => (
                    <div
                      key={item.id}
                      className="border rounded-xl overflow-hidden flex flex-col"
                    >
                      {item.gambar_url && (
                        <img
                          src={item.gambar_url}
                          alt={item.judul}
                          className="w-full h-40 object-cover"
                        />
                      )}
                      <div className="p-4 space-y-1.5">
                        {item.tahun_lulus && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                            Angkatan {item.tahun_lulus}
                          </span>
                        )}
                        <h3 className="font-bold text-slate-900">{item.judul}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {item.deskripsi}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DataSekolahPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Memuat Data Sekolah...</div>}>
      <DataSekolahContent />
    </Suspense>
  );
}