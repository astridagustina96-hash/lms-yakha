import "./globals.css";
import Navbar from "@/components/Navbar";
import { supabase } from "@/lib/supabase";

export async function generateMetadata() {
  const { data } = await supabase
    .from("school_settings")
    .select("nama_sekolah, tagline, logo_url")
    .eq("id", 1)
    .single();

  const title = data?.nama_sekolah
    ? `${data.nama_sekolah} | LMS & Sistem Informasi Sekolah`
    : "SMP YAKHA Banyuresmi | LMS & Sistem Informasi Sekolah";

  const iconUrl = data?.logo_url || "/favicon.ico";

  return {
    title,
    description:
      data?.tagline ||
      "Portal Akademik, Data Sekolah, dan Pembelajaran Digital SMP YAKHA Banyuresmi",
    icons: {
      icon: iconUrl,
      shortcut: iconUrl,
      apple: iconUrl,
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="light">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <Navbar />
        <main className="text-slate-900">{children}</main>
      </body>
    </html>
  );
}