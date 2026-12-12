import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata = {
  title: "SMP YAKHA Banyuresmi | LMS & Sistem Informasi Sekolah",
  description: "Portal Akademik, Data Sekolah, dan Pembelajaran Digital SMP YAKHA Banyuresmi",
  icons: {
    icon: "/logo-sekolah.png",
    shortcut: "/logo-sekolah.png",
    apple: "/logo-sekolah.png",
  },
};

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