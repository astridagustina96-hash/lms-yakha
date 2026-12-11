"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Newspaper,
  Calendar,
  Bell,
  Sparkles,
  BookImage,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const INFO_HEADERS: Record<string, { title: string; subtitle: string }> = {
  Semua: {
    title: "Pusat Informasi, Berita & Mading Sekolah",
    subtitle: "Seluruh pengumuman resmi, agenda kegiatan, dan majalah dinding digital sekolah.",
  },
  Pengumuman: {
    title: "Pengumuman Resmi Sekolah",
    subtitle: "Pemberitahuan penting bagi seluruh siswa, guru, dan orang tua.",
  },
  Berita: {
    title: "Berita & Liputan Kegiatan",
    subtitle: "Kabar terbaru seputar prestasi dan kegiatan belajar di sekolah.",
  },
  Agenda: {
    title: "Agenda & Kalender Kegiatan",
    subtitle: "Jadwal acara akademik, ujian, dan kegiatan kesiswaan mendatang.",
  },
  Mading: {
    title: "Majalah Sekolah & Mading Digital",
    subtitle: "Galeri karya kreatif, dokumentasi kegiatan, dan buletin visual siswa.",
  },
};

function MadingCarouselCard({ item }: { item: any }) {
  const photos: string[] =
    Array.isArray(item.galeri_foto) && item.galeri_foto.length > 0
      ? item.galeri_foto
      : item.gambar_url
      ? [item.gambar_url]
      : [];

  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (photos.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % photos.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [photos.length]);

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % photos.length);
  };

  return (
    <article className="bg-white rounded-2xl border-2 border-purple-200 overflow-hidden shadow-sm flex flex-col">
      {/* Slider Foto Mading Bergulir */}
      {photos.length > 0 && (
        <div className="relative h-64 bg-slate-900 overflow-hidden group">
          <img
            src={photos[currentIndex]}
            alt={`${item.judul} - Slide ${currentIndex + 1}`}
            className="w-full h-full object-cover transition-all duration-500"
          />

          <div className="absolute top-3 left-3 bg-purple-600/90 backdrop-blur-sm text-white text-[11px] font-bold px-3 py-1 rounded-full inline-flex items-center gap-1.5">
            <BookImage className="w-3.5 h-3.5" /> Mading ({currentIndex + 1}/{photos.length})
          </div>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevSlide}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/75 text-white p-1.5 rounded-full transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/75 text-white p-1.5 rounded-full transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="absolute bottom-2.5 inset-x-0 flex justify-center gap-1.5">
                {photos.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      currentIndex === idx ? "w-5 bg-white" : "w-1.5 bg-white/50"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <div className="p-6 flex-1 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700">
            Majalah Sekolah
          </span>
          {item.created_at && (
            <span className="text-[11px] text-slate-400">
              {new Date(item.created_at).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          )}
        </div>
        <h2 className="font-bold text-lg text-slate-900">{item.judul}</h2>
        <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
          {item.konten}
        </p>
      </div>
    </article>
  );
}

function InformasiContent() {
  const searchParams = useSearchParams();
  const activeKategori = searchParams.get("kategori") || "Semua";

  const [informasiList, setInformasiList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInformasi = async () => {
      try {
        const { data } = await supabase
          .from("informasi")
          .select("*")
          .order("created_at", { ascending: false });

        setInformasiList(data || []);
      } catch (err) {
        console.error("Gagal memuat informasi:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchInformasi();
  }, []);

  const filteredList =
    activeKategori === "Semua"
      ? informasiList
      : informasiList.filter(
          (item) => item.kategori?.toLowerCase() === activeKategori.toLowerCase()
        );

  const headerInfo = INFO_HEADERS[activeKategori] || INFO_HEADERS.Semua;

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 text-slate-900">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Dinamis Mengikuti Dropdown Informasi */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-50 text-amber-700">
            <Bell className="w-3.5 h-3.5" /> Informasi Sekolah
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
            {headerInfo.title}
          </h1>
          <p className="text-sm text-slate-500">{headerInfo.subtitle}</p>
        </div>

        {/* Daftar Informasi & Mading */}
        {loading ? (
          <div className="text-center py-12 text-sm text-slate-500">
            Memuat informasi sekolah...
          </div>
        ) : filteredList.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-2">
            <Newspaper className="w-10 h-10 text-slate-300 mx-auto" />
            <h2 className="font-bold text-slate-800">Belum Ada Konten pada Kategori Ini</h2>
            <p className="text-xs text-slate-500">
              Admin atau Guru dapat menerbitkan pengumuman, berita, agenda, maupun edisi mading
              sekolah melalui Panel Admin.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredList.map((item) =>
              item.kategori?.toLowerCase() === "mading" ? (
                <MadingCarouselCard key={item.id} item={item} />
              ) : (
                <article
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col"
                >
                  {item.gambar_url && (
                    <img
                      src={item.gambar_url}
                      alt={item.judul}
                      className="w-full h-48 object-cover"
                    />
                  )}
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> {item.kategori || "Pengumuman"}
                        </span>
                        {item.created_at && (
                          <span className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(item.created_at).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        )}
                      </div>

                      <h2 className="font-bold text-lg text-slate-900 leading-snug">
                        {item.judul}
                      </h2>
                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                        {item.konten}
                      </p>
                    </div>
                  </div>
                </article>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function InformasiPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Memuat Informasi...</div>}>
      <InformasiContent />
    </Suspense>
  );
}