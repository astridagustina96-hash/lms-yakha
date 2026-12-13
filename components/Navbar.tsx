"use client";
import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  GraduationCap,
  Menu,
  X,
  LogIn,
  ChevronDown,
  Users,
  Sparkles,
  Layers,
  Award,
  Bell,
  Newspaper,
  Calendar,
  BookImage,
  LayoutDashboard,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const DATA_SEKOLAH_SUBMENUS = [
  { label: "Tenaga Pendidik (Guru)", tab: "guru", icon: Users },
  { label: "Peserta Didik (Siswa)", tab: "siswa", icon: GraduationCap },
  { label: "Ekstrakurikuler", tab: "ekstrakurikuler", icon: Sparkles },
  { label: "Program Unggulan", tab: "program", icon: Layers },
  { label: "Data Lulusan / Alumni", tab: "lulusan", icon: Award },
];

const INFORMASI_SUBMENUS = [
  { label: "Semua Informasi", kat: "Semua", icon: Bell },
  { label: "Pengumuman Sekolah", kat: "Pengumuman", icon: Bell },
  { label: "Berita Sekolah", kat: "Berita", icon: Newspaper },
  { label: "Agenda Kegiatan", kat: "Agenda", icon: Calendar },
  { label: "Majalah Sekolah (Mading)", kat: "Mading", icon: BookImage },
];

const COLOR_DOTS: Record<string, string> = {
  amber: "bg-amber-500",
  emerald: "bg-emerald-600",
  purple: "bg-purple-600",
  blue: "bg-blue-600",
  cyan: "bg-cyan-600",
  rose: "bg-rose-600",
  indigo: "bg-indigo-600",
  teal: "bg-teal-600",
  fuchsia: "bg-fuchsia-600",
  sky: "bg-sky-600",
};

const BADGE_THEMES: Record<string, string> = {
  amber: "bg-amber-100 text-amber-800",
  emerald: "bg-emerald-100 text-emerald-700",
  purple: "bg-purple-100 text-purple-700",
  blue: "bg-blue-100 text-blue-700",
  cyan: "bg-cyan-100 text-cyan-700",
  rose: "bg-rose-100 text-rose-700",
  indigo: "bg-indigo-100 text-indigo-700",
  teal: "bg-teal-100 text-teal-700",
  fuchsia: "bg-fuchsia-100 text-fuchsia-700",
  sky: "bg-sky-100 text-sky-700",
};

const TEACHER_COLOR_PALETTE = [
  "blue",
  "cyan",
  "rose",
  "indigo",
  "teal",
  "fuchsia",
  "sky",
];

function getAutoTeacherColor(seedText: string): string {
  const clean = (seedText || "guru").toLowerCase().trim();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % TEACHER_COLOR_PALETTE.length;
  return TEACHER_COLOR_PALETTE[index];
}

function NavbarContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "guru";
  const currentKat = searchParams.get("kategori") || "Semua";

  const [open, setOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mobileSub, setMobileSub] = useState<string | null>(null);

  const [school, setSchool] = useState({
    nama_sekolah: "SMP YAKHA Banyuresmi",
    tagline: "Sistem Informasi & LMS Terpadu",
    logo_url: "",
  });

  const [tasks, setTasks] = useState<any[]>([]);

  useEffect(() => {
    const fetchNavbarData = async () => {
      const [{ data: schoolData }, { data: tasksData }] = await Promise.all([
        supabase
          .from("school_settings")
          .select("nama_sekolah, tagline, logo_url")
          .eq("id", 1)
          .single(),
        supabase
          .from("assignments")
          .select("id, judul, tipe_tugas, sub_program, mata_pelajaran, guru_id, tema_warna")
          .order("created_at", { ascending: false })
          .limit(25),
      ]);

      if (schoolData) setSchool(schoolData);
      setTasks(tasksData || []);
    };

    fetchNavbarData();
  }, [pathname]);

  const literasiTasks = tasks.filter(
    (t) =>
      t.tipe_tugas === "program_sekolah" &&
      (t.sub_program || "Program Literasi") === "Program Literasi"
  );
  const kokurikulerTasks = tasks.filter(
    (t) => t.tipe_tugas === "program_sekolah" && t.sub_program === "Tugas Kokurikuler"
  );
  const unggulanTasks = tasks.filter(
    (t) => t.tipe_tugas === "program_sekolah" && t.sub_program === "Program Unggulan"
  );
  const teacherTasks = tasks.filter((t) => t.tipe_tugas !== "program_sekolah");

  const renderCompactTaskLink = (
    t: any,
    badgeText: string,
    forcedColor: string,
    closeFn: () => void
  ) => {
    const dotClass = COLOR_DOTS[forcedColor] || "bg-blue-600";
    const badgeClass = BADGE_THEMES[forcedColor] || "bg-blue-100 text-blue-700";

    return (
      <Link
        key={t.id}
        href={`/pembelajaran/tugas/${t.id}`}
        onClick={closeFn}
        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs hover:bg-slate-50 transition"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
          <span className="font-semibold text-slate-800 truncate">{t.judul}</span>
        </div>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ${badgeClass}`}>
          {badgeText}
        </span>
      </Link>
    );
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo & Nama Sekolah */}
        <Link href="/" className="flex items-center gap-3">
          {school.logo_url ? (
            <img
              src={school.logo_url}
              alt="Logo Sekolah"
              className="w-10 h-10 rounded-xl object-contain bg-white border border-slate-100 p-0.5"
            />
          ) : (
            <div className="bg-blue-600 text-white p-2 rounded-xl">
              <GraduationCap className="w-6 h-6" />
            </div>
          )}
          <div>
            <span className="font-bold text-slate-900 block leading-tight">
              {school.nama_sekolah}
            </span>
            <span className="text-[11px] text-slate-500 block">{school.tagline}</span>
          </div>
        </Link>

        {/* Menu Desktop dengan Dropdown */}
        <nav className="hidden md:flex items-center gap-1">
          <Link
            href="/"
            className={`px-3.5 py-2 rounded-xl text-sm font-medium transition ${
              pathname === "/"
                ? "bg-blue-50 text-blue-700 font-semibold"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            Beranda
          </Link>

          {/* 1. Dropdown: Data Sekolah */}
          <div
            className="relative"
            onMouseEnter={() => setActiveDropdown("data-sekolah")}
            onMouseLeave={() => setActiveDropdown(null)}
          >
            <button
              type="button"
              onClick={() =>
                setActiveDropdown(activeDropdown === "data-sekolah" ? null : "data-sekolah")
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition ${
                pathname === "/data-sekolah"
                  ? "bg-blue-50 text-blue-700 font-semibold"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span>Data Sekolah</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  activeDropdown === "data-sekolah" ? "rotate-180" : ""
                }`}
              />
            </button>

            {activeDropdown === "data-sekolah" && (
              <div className="absolute left-0 top-full pt-1.5 w-60 z-50">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xl py-2 px-1.5 space-y-0.5">
                  {DATA_SEKOLAH_SUBMENUS.map((item) => {
                    const Icon = item.icon;
                    const isSubActive =
                      pathname === "/data-sekolah" && currentTab === item.tab;
                    return (
                      <Link
                        key={item.tab}
                        href={`/data-sekolah?tab=${item.tab}`}
                        onClick={() => setActiveDropdown(null)}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                          isSubActive
                            ? "bg-blue-50 text-blue-700"
                            : "text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                        }`}
                      >
                        <Icon className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 2. Dropdown: Informasi */}
          <div
            className="relative"
            onMouseEnter={() => setActiveDropdown("informasi")}
            onMouseLeave={() => setActiveDropdown(null)}
          >
            <button
              type="button"
              onClick={() =>
                setActiveDropdown(activeDropdown === "informasi" ? null : "informasi")
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition ${
                pathname === "/informasi"
                  ? "bg-blue-50 text-blue-700 font-semibold"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span>Informasi</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  activeDropdown === "informasi" ? "rotate-180" : ""
                }`}
              />
            </button>

            {activeDropdown === "informasi" && (
              <div className="absolute left-0 top-full pt-1.5 w-64 z-50">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xl py-2 px-1.5 space-y-0.5">
                  {INFORMASI_SUBMENUS.map((item) => {
                    const Icon = item.icon;
                    const isSubActive =
                      pathname === "/informasi" && currentKat === item.kat;
                    return (
                      <Link
                        key={item.kat}
                        href={`/informasi?kategori=${item.kat}`}
                        onClick={() => setActiveDropdown(null)}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                          isSubActive
                            ? "bg-blue-50 text-blue-700"
                            : "text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            item.kat === "Mading" ? "text-purple-600" : "text-amber-600"
                          }`}
                        />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 3. Dropdown: Pembelajaran (Warna Otomatis per Program & per Guru Mapel) */}
          <div
            className="relative"
            onMouseEnter={() => setActiveDropdown("pembelajaran")}
            onMouseLeave={() => setActiveDropdown(null)}
          >
            <button
              type="button"
              onClick={() =>
                setActiveDropdown(activeDropdown === "pembelajaran" ? null : "pembelajaran")
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition ${
                pathname.startsWith("/pembelajaran")
                  ? "bg-blue-50 text-blue-700 font-semibold"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span>Pembelajaran</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  activeDropdown === "pembelajaran" ? "rotate-180" : ""
                }`}
              />
            </button>

            {activeDropdown === "pembelajaran" && (
              <div className="absolute right-0 top-full pt-1.5 w-80 z-50">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xl py-2.5 px-2 space-y-2 max-h-[82vh] overflow-y-auto">
                  <Link
                    href="/pembelajaran"
                    onClick={() => setActiveDropdown(null)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Dashboard Ruang Belajar</span>
                  </Link>

                  {/* 1. Program Literasi (Oranye) */}
                  {literasiTasks.length > 0 && (
                    <div className="pt-1 border-t border-slate-100">
                      <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                        Program Literasi
                      </span>
                      {literasiTasks.map((t) =>
                        renderCompactTaskLink(t, "Literasi", "amber", () => setActiveDropdown(null))
                      )}
                    </div>
                  )}

                  {/* 2. Tugas Kokurikuler (Hijau) */}
                  {kokurikulerTasks.length > 0 && (
                    <div className="pt-1 border-t border-slate-100">
                      <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                        Tugas Kokurikuler
                      </span>
                      {kokurikulerTasks.map((t) =>
                        renderCompactTaskLink(t, "Kokurikuler", "emerald", () =>
                          setActiveDropdown(null)
                        )
                      )}
                    </div>
                  )}

                  {/* 3. Program Unggulan (Ungu) */}
                  {unggulanTasks.length > 0 && (
                    <div className="pt-1 border-t border-slate-100">
                      <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                        Program Unggulan
                      </span>
                      {unggulanTasks.map((t) =>
                        renderCompactTaskLink(t, "Unggulan", "purple", () =>
                          setActiveDropdown(null)
                        )
                      )}
                    </div>
                  )}

                  {/* 4. Tugas Guru (Warna Berbeda Otomatis per Guru / Mapel) */}
                  <div className="pt-1 border-t border-slate-100">
                    <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                      Tugas Guru
                    </span>
                    {teacherTasks.length === 0 ? (
                      <p className="px-3 py-1.5 text-[11px] text-slate-400">
                        Belum ada tugas dari guru
                      </p>
                    ) : (
                      teacherTasks.map((t) =>
                        renderCompactTaskLink(
                          t,
                          t.mata_pelajaran || "Mapel",
                          getAutoTeacherColor(String(t.guru_id || t.mata_pelajaran || t.id)),
                          () => setActiveDropdown(null)
                        )
                      )
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link
            href="/login"
            className="ml-2 inline-flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-blue-700 transition"
          >
            <LogIn className="w-4 h-4" /> Portal Login
          </Link>
        </nav>

        {/* Tombol Mobile */}
        <button
          onClick={() => setOpen(!open)}
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Menu Mobile Accordion */}
      {open && (
        <div className="md:hidden bg-white border-t px-4 py-3 space-y-1 max-h-[85vh] overflow-y-auto">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Beranda
          </Link>

          <div>
            <button
              type="button"
              onClick={() =>
                setMobileSub(mobileSub === "data-sekolah" ? null : "data-sekolah")
              }
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <span>Data Sekolah</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  mobileSub === "data-sekolah" ? "rotate-180" : ""
                }`}
              />
            </button>
            {mobileSub === "data-sekolah" && (
              <div className="pl-4 pr-2 py-1 space-y-1 bg-slate-50 rounded-xl mt-1">
                {DATA_SEKOLAH_SUBMENUS.map((item) => (
                  <Link
                    key={item.tab}
                    href={`/data-sekolah?tab=${item.tab}`}
                    onClick={() => setOpen(false)}
                    className="block px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-blue-600"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div>
            <button
              type="button"
              onClick={() => setMobileSub(mobileSub === "informasi" ? null : "informasi")}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <span>Informasi</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  mobileSub === "informasi" ? "rotate-180" : ""
                }`}
              />
            </button>
            {mobileSub === "informasi" && (
              <div className="pl-4 pr-2 py-1 space-y-1 bg-slate-50 rounded-xl mt-1">
                {INFORMASI_SUBMENUS.map((item) => (
                  <Link
                    key={item.kat}
                    href={`/informasi?kategori=${item.kat}`}
                    onClick={() => setOpen(false)}
                    className="block px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-blue-600"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div>
            <button
              type="button"
              onClick={() =>
                setMobileSub(mobileSub === "pembelajaran" ? null : "pembelajaran")
              }
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <span>Pembelajaran</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  mobileSub === "pembelajaran" ? "rotate-180" : ""
                }`}
              />
            </button>
            {mobileSub === "pembelajaran" && (
              <div className="pl-3 pr-2 py-1.5 space-y-1 bg-slate-50 rounded-xl mt-1">
                <Link
                  href="/pembelajaran"
                  onClick={() => setOpen(false)}
                  className="block px-3 py-2 rounded-lg text-xs font-bold text-blue-600"
                >
                  Dashboard Ruang Belajar
                </Link>
                {literasiTasks.map((t) =>
                  renderCompactTaskLink(t, "Literasi", "amber", () => setOpen(false))
                )}
                {kokurikulerTasks.map((t) =>
                  renderCompactTaskLink(t, "Kokurikuler", "emerald", () => setOpen(false))
                )}
                {unggulanTasks.map((t) =>
                  renderCompactTaskLink(t, "Unggulan", "purple", () => setOpen(false))
                )}
                {teacherTasks.map((t) =>
                  renderCompactTaskLink(
                    t,
                    t.mata_pelajaran || "Mapel",
                    getAutoTeacherColor(String(t.guru_id || t.mata_pelajaran || t.id)),
                    () => setOpen(false)
                  )
                )}
              </div>
            )}
          </div>

          <Link
            href="/login"
            onClick={() => setOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-semibold text-blue-600"
          >
            Masuk Portal LMS
          </Link>
        </div>
      )}
    </header>
  );
}

export default function Navbar() {
  return (
    <Suspense
      fallback={
        <header className="bg-white border-b border-slate-200 h-16 sticky top-0 z-50" />
      }
    >
      <NavbarContent />
    </Suspense>
  );
}