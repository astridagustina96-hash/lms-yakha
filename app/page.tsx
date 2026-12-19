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
  ChevronLeft,
  ChevronRight,
  Trophy,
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
  const [ekskulList, setEkskulList] = useState<any[]>([]);
  const [latestNews, setLatestNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // State untuk carousel foto beranda otomatis
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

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
        const allEkskul = allItems.filter((i: any) => i.kategori === "ekstrakurikuler");
        setStats({
          guru: guruRes.count || 0,
          siswa: siswaRes.count || 0,
          ekskul: allEkskul.length,
        });
        setPrograms(allItems.filter((i: any) => i.kategori === "program").slice(0, 3));
        setEkskulList(allEkskul);
        setLatestNews(newsRes.data || []);
      } catch (err) {
        console.error("Gagal memuat sebagian data beranda:", err);
      } finally {
        setLoading(false);
      }
    };

    loadHomeData();
  }, []);

  // Gabungkan foto dari Panel Admin + foto referensi sekolah
  const adminSlides = [
    {
      url: settings?.hero_image_url,
      title: settings?.hero_judul || settings?.nama_sekolah || "Lingkungan Sekolah",
    },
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
  ].filter((item) => item.url && String(item.url).trim() !== "");

  const referenceSlides = [
    {
      url: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1200&q=80",
      title: "Lingkungan Belajar yang Nyaman & Kondusif",
    },
    {
      url: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=80",
      title: "Kegiatan Belajar Mengajar Aktif & Kreatif",
    },
    {
      url: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80",
      title: "Pengembangan Prestasi Akademik & Karakter",
    },
  ];

  const carouselSlides =
    adminSlides.length >= 2
      ? [...adminSlides, ...referenceSlides]
      : [...adminSlides, ...referenceSlides];

  // Auto-slide setiap 4.5 detik
  useEffect(() => {
    if (loading || carouselSlides.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % carouselSlides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [loading, carouselSlides.length, isPaused]);

  const handlePrevSlide = () => {
    setCurrentSlide((prev) => (prev === 0 ? carouselSlides.length - 1 : prev - 1));
  };

  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % carouselSlides.length);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-500">
        Memuat halaman beranda sekolah...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-blue-50/30 to-slate-100 text-slate-900">
      {/* 1. HERO FULL-BLEED DENGAN FOTO TRANSPARAN DI BELAKANG TAGLINE */}
      <section className="relative min-h-[500px] md:min-h-[580px] flex items-center overflow-hidden bg-slate-900">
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
          <div className="max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-semibold shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{settings?.tagline || "Portal Resmi & LMS Terpadu"}</span>
            </div>

            <div className="inline-block bg-white/10 backdrop-blur-md border border-white/20 px-5 py-3.5 rounded-2xl shadow-lg">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white leading-tight drop-shadow-sm">
                {settings?.hero_judul || settings?.nama_sekolah}
              </h1>
            </div>

            <p className="text-slate-100 text-sm md:text-base leading-relaxed bg-black/25 backdrop-blur-md p-4 rounded-2xl border border-white/15 shadow-sm">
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
        <div className="grid grid-cols-3 gap-4 bg-white/85 backdrop-blur-md p-6 md:p-7 rounded-2xl border border-white/70 shadow-lg shadow-slate-200/60 text-center">
          <div>
            <p className="text-2xl md:text-4xl font-extrabold text-blue-600">{stats.guru}</p>
            <p className="text-xs md:text-sm font-semibold text-slate-600 mt-1">Tenaga Pendidik</p>
          </div>
          <div className="border-x border-slate-200/80">
            <p className="text-2xl md:text-4xl font-extrabold text-emerald-600">{stats.siswa}</p>
            <p className="text-xs md:text-sm font-semibold text-slate-600 mt-1">Siswa Aktif</p>
          </div>
          <div>
            <p className="text-2xl md:text-4xl font-extrabold text-purple-600">{stats.ekskul}</p>
            <p className="text-xs md:text-sm font-semibold text-slate-600 mt-1">Ekstrakurikuler</p>
          </div>
        </div>
      </section>

      {/* 3. CAROUSEL GALERI FOTO KEGIATAN & REFERENSI (OTOMATIS BERGULIR & SESUAI FOTO ASLI) */}
      <section className="max-w-6xl mx-auto px-4 pt-14 space-y-5">
        <div className="bg-white/70 backdrop-blur-md border border-blue-200/60 rounded-2xl p-4 md:p-5 shadow-sm flex flex-wrap justify-between items-center gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 backdrop-blur-sm border border-blue-200/70 px-3 py-1 rounded-full">
              <Camera className="w-3.5 h-3.5" /> Dokumentasi & Sorotan
            </span>
            <h2 className="text-xl md:text-2xl font-bold text-slate-900 mt-2">
              Galeri Kegiatan & Fasilitas Sekolah
            </h2>
          </div>
          <Link
            href="/data-sekolah"
            className="text-xs font-semibold text-blue-700 bg-blue-50/80 hover:bg-blue-100/80 border border-blue-200/60 px-4 py-2 rounded-xl transition"
          >
            Lihat Program & Ekskul →
          </Link>
        </div>

        <div
          className="relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-md group"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div
            className="flex transition-transform duration-700 ease-in-out"
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {carouselSlides.map((slide, idx) => (
              <div
                key={idx}
                className="w-full shrink-0 flex items-center justify-center relative bg-slate-950 min-h-[280px] sm:min-h-[380px] md:min-h-[460px]"
              >
                <img
                  src={slide.url}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-35 scale-110 pointer-events-none"
                />

                <img
                  src={slide.url}
                  alt={slide.title || `Foto Sekolah ${idx + 1}`}
                  className="relative z-10 w-full max-h-[520px] object-contain mx-auto"
                />

                {slide.title && (
                  <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-6 pt-12 pb-9 text-white">
                    <div className="inline-block bg-white/15 backdrop-blur-md border border-white/25 px-4 py-2 rounded-xl">
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-amber-200 mb-0.5">
                        Foto {idx + 1} / {carouselSlides.length}
                      </span>
                      <h3 className="text-base md:text-lg font-bold drop-shadow">
                        {slide.title}
                      </h3>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {carouselSlides.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrevSlide}
                aria-label="Foto sebelumnya"
                className="absolute left-3 top-1/2 -translate-y-1/2 z-30 p-2.5 rounded-full bg-white/85 hover:bg-white text-slate-900 shadow-lg opacity-80 group-hover:opacity-100 transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleNextSlide}
                aria-label="Foto berikutnya"
                className="absolute right-3 top-1/2 -translate-y-1/2 z-30 p-2.5 rounded-full bg-white/85 hover:bg-white text-slate-900 shadow-lg opacity-80 group-hover:opacity-100 transition"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5">
                {carouselSlides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentSlide(idx)}
                    aria-label={`Lihat foto ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === currentSlide
                        ? "w-6 bg-white"
                        : "w-2 bg-white/50 hover:bg-white/80"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* 4. SAMBUTAN KEPALA SEKOLAH + VISI & MISI */}
      {(settings?.sambutan_kepsek || settings?.visi) && (
        <section className="max-w-6xl mx-auto px-4 py-14 grid md:grid-cols-2 gap-6">
          <div className="bg-white/75 backdrop-blur-md p-6 md:p-8 rounded-2xl border border-blue-200/60 shadow-sm space-y-4">
            <div className="bg-blue-50/70 backdrop-blur-sm border border-blue-200/60 p-4 rounded-xl space-y-1.5">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-white/70 px-2.5 py-0.5 rounded-full">
                Sambutan Pimpinan
              </span>
              <h2 className="text-xl font-bold text-slate-900">
                {settings?.nama_kepsek || "Kepala Sekolah"}
              </h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {settings?.sambutan_kepsek}
            </p>
          </div>

          <div className="bg-white/75 backdrop-blur-md p-6 md:p-8 rounded-2xl border border-emerald-200/60 shadow-sm space-y-4">
            <div className="bg-emerald-50/70 backdrop-blur-sm border border-emerald-200/60 p-4 rounded-xl space-y-1.5">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-white/70 px-2.5 py-0.5 rounded-full">
                Arah & Tujuan
              </span>
              <h2 className="text-xl font-bold text-slate-900">Visi & Misi Sekolah</h2>
            </div>
            <div className="space-y-3 text-sm">
              <div className="bg-emerald-50/50 backdrop-blur-sm p-4 rounded-xl border border-emerald-100">
                <strong className="text-emerald-900 block mb-1">Visi:</strong>
                <p className="text-slate-700">{settings?.visi}</p>
              </div>
              <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/60">
                <strong className="text-slate-900 block mb-1">Misi:</strong>
                <p className="text-slate-700 whitespace-pre-line leading-relaxed">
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
          <div className="bg-white/70 backdrop-blur-md border border-blue-200/60 rounded-2xl p-4 md:p-5 shadow-sm flex flex-wrap justify-between items-center gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-blue-600" /> Program Unggulan Sekolah
              </h2>
              <p className="text-xs text-slate-600 mt-1 bg-blue-50/70 inline-block px-2.5 py-1 rounded-lg border border-blue-100">
                Inovasi akademik dan pengembangan karakter siswa
              </p>
            </div>
            <Link
              href="/data-sekolah"
              className="text-xs font-semibold text-blue-700 bg-blue-50/80 hover:bg-blue-100/80 border border-blue-200/60 px-4 py-2 rounded-xl transition"
            >
              Lihat Semua →
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {programs.map((prog) => (
              <div
                key={prog.id}
                className="bg-white/80 backdrop-blur-md p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-2 hover:shadow-md transition"
              >
                <CheckCircle2 className="w-6 h-6 text-blue-600" />
                <h3 className="font-bold text-slate-900 bg-blue-50/60 px-3 py-1.5 rounded-xl border border-blue-100/80">
                  {prog.judul}
                </h3>
                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {prog.deskripsi}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. EKSTRAKURIKULER SEKOLAH */}
      {ekskulList.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 pb-14 space-y-5">
          <div className="bg-white/70 backdrop-blur-md border border-purple-200/60 rounded-2xl p-4 md:p-5 shadow-sm flex flex-wrap justify-between items-center gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-purple-600" /> Ekstrakurikuler Sekolah
              </h2>
              <p className="text-xs text-slate-600 mt-1 bg-purple-50/70 inline-block px-2.5 py-1 rounded-lg border border-purple-100">
                Wadah pengembangan minat, bakat, dan prestasi siswa di luar jam pelajaran
              </p>
            </div>
            <Link
              href="/data-sekolah"
              className="text-xs font-semibold text-purple-700 bg-purple-50/80 hover:bg-purple-100/80 border border-purple-200/60 px-4 py-2 rounded-xl transition"
            >
              Lihat Semua →
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {ekskulList.map((ekskul) => (
              <div
                key={ekskul.id}
                className="bg-white/80 backdrop-blur-md rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col hover:shadow-md transition"
              >
                {ekskul.gambar_url && (
                  <div className="w-full h-48 bg-slate-100/80 flex items-center justify-center p-1">
                    <img
                      src={ekskul.gambar_url}
                      alt={ekskul.judul}
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
                <div className="p-5 space-y-2 flex-1">
                  <span className="inline-block text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-purple-100/70 text-purple-700 border border-purple-200/60">
                    Ekstrakurikuler
                  </span>
                  <h3 className="font-bold text-slate-900 text-base bg-purple-50/60 px-3 py-1.5 rounded-xl border border-purple-100/80">
                    {ekskul.judul}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {ekskul.deskripsi}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7. INFORMASI & BERITA TERBARU */}
      {latestNews.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 pb-14 space-y-5">
          <div className="bg-white/70 backdrop-blur-md border border-amber-200/60 rounded-2xl p-4 md:p-5 shadow-sm flex flex-wrap justify-between items-center gap-3">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-amber-600" /> Informasi & Pengumuman Terbaru
            </h2>
            <Link
              href="/informasi"
              className="text-xs font-semibold text-amber-800 bg-amber-50/80 hover:bg-amber-100/80 border border-amber-200/60 px-4 py-2 rounded-xl transition"
            >
              Semua Informasi →
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {latestNews.map((news) => (
              <div
                key={news.id}
                className="bg-white/80 backdrop-blur-md rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col hover:shadow-md transition"
              >
                {news.gambar_url && (
                  <div className="w-full h-48 bg-slate-100/80 flex items-center justify-center p-1">
                    <img
                      src={news.gambar_url}
                      alt={news.judul}
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
                <div className="p-5 space-y-2 flex-1">
                  <span className="inline-block text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-100/70 text-amber-800 border border-amber-200/60">
                    {news.kategori || "Pengumuman"}
                  </span>
                  <h3 className="font-bold text-slate-900 text-sm bg-amber-50/60 px-3 py-1.5 rounded-xl border border-amber-100/80">
                    {news.judul}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-3">{news.konten}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 8. FOOTER & KONTAK RESMI SEKOLAH */}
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