import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const { userId, password } = await req.json();

    if (!userId || !password) {
      return NextResponse.json(
        { error: "ID Pengguna dan Kata Sandi wajib diisi." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: "Konfigurasi NEXT_PUBLIC_SUPABASE_URL / KEY belum ditemukan di .env.local" },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await supabase.rpc("verify_user_login", {
      p_nis_nip: String(userId).trim(),
      p_password: String(password),
    });

    if (error) {
      return NextResponse.json(
        { error: "Gagal verifikasi database: " + error.message },
        { status: 400 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "ID Pengguna atau Kata Sandi salah." },
        { status: 401 }
      );
    }

    const user = Array.isArray(data) ? data[0] : data;
    if (!user) {
      return NextResponse.json(
        { error: "ID Pengguna atau Kata Sandi salah." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({ success: true, user });

    response.cookies.set("lms_session", JSON.stringify(user), {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
});

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Gagal memproses login." },
      { status: 500 }
    );
  }
}