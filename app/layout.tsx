import { Lora } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { supabase } from "@/lib/supabase";

const lora = Lora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-lora",
});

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
    <html lang="id" className={`light ${lora.variable}`}>
      <body className={`${lora.className} bg-slate-50 text-slate-900 antialiased`}>
        <Navbar />
        <main className="text-slate-900">{children}</main>
      </body>
    </html>
  );
}
```[cite: 5]

Jangan lupa tambahkan aturan berikut di **`app/globals.css`** agar CSS global juga menggunakan Lora:

```css
body {
  font-family: var(--font-lora), "Lora", Georgia, serif;
}