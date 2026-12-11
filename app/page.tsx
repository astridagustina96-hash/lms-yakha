"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Award,
  ArrowRight,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  Newspaper,
  Sparkles,
  Camera,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function HomePage() {
  const [settings, setSettings] = useState<any>({
    nama_sekolah: "SMP YAKHA Banyuresmi",
    tagline: "Mencetak Siswa-Siswi yang BERIMAN SAKTI",
    hero_judul: "SMP YAKHA BANYURESMI",
    hero_subjudul:
      "Portal resmi informasi sekolah, transparansi akademik, dan ruang pembelajaran digital terpadu.",
  });
  const [stats, setStats] = useState({ guru: 0, siswa: 0, ekskul: 0 });
  const [programs, setPrograms] = useState<any[]>([]);
  const [latestNews, setLatestNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const [settingRes, guruRes, siswaRes, schoolRes, newsRes] = await Promise.all([
          supabase.from("school_settings").select("*").eq("id", 1).maybeSingle(),
          supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "guru"),
          supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "siswa"),
          supabase.from("school_data").select("*").order("id", { ascending: false }),
          supabase.from("informasi").select("*").order("created_at", { ascending: false }).limit(3),
        ]);

        if (settingRes.data) {
          setSettings(settingRes.data);
        }

        const allItems = schoolRes.data || [];
        setStats({
          guru: guruRes.count || 0,
          siswa: siswaRes.count || 0,
          ekskul: allItems.filter((i: any) => i.kategori === "ekstrakurikuler").length,
        });
        setPrograms(allItems.filter((i: any) => i.kategori === "program").slice(0, 3));
        setLatestNews(newsRes.data || []);
      } catch (err) {
        console.error("Gagal memuat sebagian data beranda:", err);
      } finally {
        setLoading(false);
      }
    };

    loadHomeData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-500">
        Memuat halaman beranda sekolah...
      </div>
    );
  }

  const galleryItems = [
    {
      url: settings?.promo_image_1,
      title: settings?.promo_judul_1 || "Kegiatan Belajar & Praktikum",
    },
    {
      url: settings?.promo_image_2,
      title: settings?.promo_judul_2 || "Ekstrakurikuler & Bakat Siswa",
    },
    {
      url: settings?.promo_image_3,
      title: settings?.promo_judul_3 || "Prestasi & Lingkungan Sekolah",
    },
  ].filter((item) => item.url);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* 1. HERO FULL-BLEED DENGAN FOTO TRANSPARAN DI BELAKANG TAGLINE */}
      <section className="relative min-h-[540px] md:min-h-[620px] flex items-center overflow-hidden bg-slate-900">
        {settings?.hero_image_url ? (
          <img
            src={settings.hero_image_url}
            alt={settings.nama_sekolah || "Latar Sekolah"}
            className="absolute inset-0 w-full h-full object-cover object-center scale-105"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900" />
        )}

        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-900/65 to-slate-900/35" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 py-16 md:py-24 w-full">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-semibold shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{settings?.tagline || "Portal Resmi & LMS Terpadu"}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white leading-tight drop-shadow-sm">
              {settings?.hero_judul || settings?.nama_sekolah}
            </h1>

            <p className="text-slate-200 text-sm md:text-base leading-relaxed bg-black/20 backdrop-blur-sm p-4 rounded-2xl border border-white/10">
              {settings?.hero_subjudul}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/pembelajaran"
                className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3.5 rounded-xl text-sm font-semibold hover:bg-blue-500 transition shadow-lg shadow-blue-950/40"
              >
                Masuk Ruang Belajar <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/data-sekolah"
                className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-md text-white border border-white/30 px-6 py-3.5 rounded-xl text-sm font-semibold hover:bg-white/25 transition"
              >
                Jelajahi Profil Sekolah
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. STATISTIK WARGA SEKOLAH OTOMATIS */}
      <section className="max-w-6xl mx-auto px-4 -mt-10 relative z-20">
        <div className="grid grid-cols-3 gap-4 bg-white/95 backdrop-blur-md p-6 md:p-7 rounded-2xl border border-slate-200/80 shadow-lg shadow-slate-200/50 text-center">
          <div>
            <p className="text-2xl md:text-4xl font-extrabold text-blue-600">{stats.guru}</p>
            <p className="text-xs md:text-sm font-semibold text-slate-600 mt-1">Tenaga Pendidik</p>
          </div>
          <div className="border-x border-slate-200">
            <p className="text-2xl md:text-4xl font-extrabold text-emerald-600">{stats.siswa}</p>
            <p className="text-xs md:text-sm font-semibold text-slate-600 mt-1">Siswa Aktif</p>
          </div>
          <div>
            <p className="text-2xl md:text-4xl font-extrabold text-purple-600">{stats.ekskul}</p>
            <p className="text-xs md:text-sm font-semibold text-slate-600 mt-1">Ekstrakurikuler</p>
          </div>
        </div>
      </section>

      {/* 3. GALERI FOTO KEGIATAN & PROMOSI SEKOLAH */}
      {galleryItems.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 pt-14 space-y-6">
          <div className="flex flex-wrap justify-between items-end gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 flex items-center gap-1.5">
                <Camera className="w-4 h-4" /> Dokumentasi & Sorotan
              </span>
              <h2 className="text-2xl font-bold text-slate-900 mt-1">
                Galeri Kegiatan & Fasilitas Sekolah
              </h2>
            </div>
            <Link href="/data-sekolah" className="text-xs font-semibold text-blue-600 hover:underline">
              Lihat Program & Ekskul →
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {galleryItems.map((item, idx) => (
              <div
                key={idx}
                className="group relative h-64 rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-900"
              >
                <img
                  src={item.url}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/20 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-5">
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-white mb-1.5">
                    Sorotan Sekolah
                  </span>
                  <h3 className="text-white font-bold text-base leading-snug">{item.title}</h3>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. SAMBUTAN KEPALA SEKOLAH + VISI & MISI */}
      {(settings?.sambutan_kepsek || settings?.visi) && (
        <section className="max-w-6xl mx-auto px-4 py-14 grid md:grid-cols-2 gap-6">
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Sambutan Pimpinan
            </span>
            <h2 className="text-xl font-bold text-slate-900">
              {settings?.nama_kepsek || "Kepala Sekolah"}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {settings?.sambutan_kepsek}
            </p>
          </div>

          <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Arah & Tujuan
            </span>
            <h2 className="text-xl font-bold text-slate-900">Visi & Misi Sekolah</h2>
            <div className="space-y-3 text-sm">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                <strong className="text-slate-900 block mb-1">Visi:</strong>
                <p className="text-slate-600">{settings?.visi}</p>
              </div>
              <div>
                <strong className="text-slate-900 block mb-1">Misi:</strong>
                <p className="text-slate-600 whitespace-pre-line leading-relaxed">
                  {settings?.misi}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. PROGRAM UNGGULAN SEKOLAH */}
      {programs.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 pb-14 space-y-5">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-blue-600" /> Program Unggulan Sekolah
              </h2>
              <p className="text-xs text-slate-500">
                Inovasi akademik dan pengembangan karakter siswa
              </p>
            </div>
            <Link href="/data-sekolah" className="text-xs font-semibold text-blue-600 hover:underline">
              Lihat Semua →
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {programs.map((prog) => (
              <div
                key={prog.id}
                className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2"
              >
                <CheckCircle2 className="w-6 h-6 text-blue-600" />
                <h3 className="font-bold text-slate-900">{prog.judul}</h3>
                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {prog.deskripsi}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. INFORMASI & BERITA TERBARU */}
      {latestNews.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 pb-14 space-y-5">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-amber-600" /> Informasi & Pengumuman Terbaru
            </h2>
            <Link href="/informasi" className="text-xs font-semibold text-blue-600 hover:underline">
              Semua Informasi →
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {latestNews.map((news) => (
              <div
                key={news.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
              >
                {news.gambar_url && (
                  <img
                    src={news.gambar_url}
                    alt={news.judul}
                    className="w-full h-40 object-cover"
                  />
                )}
                <div className="p-5 space-y-2 flex-1">
                  <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-amber-50 text-amber-700">
                    {news.kategori || "Pengumuman"}
                  </span>
                  <h3 className="font-bold text-slate-900 text-sm">{news.judul}</h3>
                  <p className="text-xs text-slate-600 line-clamp-3">{news.konten}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7. FOOTER & KONTAK RESMI SEKOLAH */}
      <footer className="bg-slate-900 text-slate-300 py-12 px-4">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-start gap-8">
          <div className="space-y-2.5 max-w-md">
            <h3 className="font-bold text-lg text-white">{settings?.nama_sekolah}</h3>
            <p className="text-xs text-slate-400">{settings?.tagline}</p>
            <div className="pt-2 space-y-2 text-xs text-slate-300">
              {settings?.alamat && (
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-400 shrink-0" /> {settings.alamat}
                </p>
              )}
              {settings?.telepon && (
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-blue-400 shrink-0" /> {settings.telepon}
                </p>
              )}
              {settings?.email_sekolah && (
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-400 shrink-0" /> {settings.email_sekolah}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-bold text-white uppercase tracking-wider">
              Tautan Cepat & Sosial Media
            </p>
            <div className="flex flex-col gap-2 text-slate-400">
              <Link href="/data-sekolah" className="hover:text-white">
                Direktori Guru, Siswa & Lulusan
              </Link>
              <Link href="/informasi" className="hover:text-white">
                Papan Informasi & Agenda
              </Link>
              {settings?.instagram_url && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-pink-400 font-semibold hover:underline"
                >
                  Instagram Resmi Sekolah →
                </a>
              )}
              {settings?.youtube_url && (
                <a
                  href={settings.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-400 font-semibold hover:underline"
                >
                  Channel YouTube Sekolah →
                </a>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}