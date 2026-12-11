import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";

export async function POST(req: Request) {
  try {
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const body = await req.json();
    const {
      password,
      nis_nip,
      full_name,
      role,
      rombel,
      mata_pelajaran,
      rombel_diampu,
      prestasi,
    } = body;

    if (!nis_nip || !full_name || !password || !role) {
      return NextResponse.json(
        { error: "ID (NIS/NIP), Nama Lengkap, Peran, dan Password wajib diisi." },
        { status: 400 }
      );
    }

    const cleanId = String(nis_nip).trim();

    // Cek apakah ID sudah dipakai
    const { data: existing } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("nis_nip", cleanId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: `ID "${cleanId}" sudah terdaftar. Gunakan ID lain.` },
        { status: 400 }
      );
    }

    // Enkripsi password lewat fungsi SQL
    const { data: hashed, error: hashErr } = await supabaseAdmin.rpc(
      "hash_user_password",
      { p_password: String(password) }
    );

    if (hashErr || !hashed) {
      return NextResponse.json(
        { error: "Gagal mengenkripsi password: " + (hashErr?.message || "") },
        { status: 500 }
      );
    }

    const rombelArray =
      role === "guru" && rombel_diampu
        ? String(rombel_diampu)
            .split(",")
            .map((r) => r.trim())
            .filter(Boolean)
        : [];

    const { error: insertErr } = await supabaseAdmin.from("profiles").insert({
      id: randomUUID(),
      nis_nip: cleanId,
      full_name: full_name.trim(),
      role,
      password_hash: hashed,
      rombel: role === "siswa" ? rombel?.trim() || null : null,
      mata_pelajaran: role === "guru" ? mata_pelajaran?.trim() || null : null,
      rombel_diampu: rombelArray,
      prestasi: prestasi?.trim() || null,
    });

    if (insertErr) {
      return NextResponse.json(
        { error: "Gagal mendaftarkan akun: " + insertErr.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}