import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const body = await req.json();
    const {
      id,
      nis_nip,
      full_name,
      role,
      password,
      rombel,
      mata_pelajaran,
      rombel_diampu,
      prestasi,
    } = body;

    if (!id || !nis_nip || !full_name || !role) {
      return NextResponse.json(
        { error: "ID Akun, NIS/NIP, Nama Lengkap, dan Peran wajib diisi." },
        { status: 400 }
      );
    }

    const rombelArray =
      role === "guru" && rombel_diampu
        ? Array.isArray(rombel_diampu)
          ? rombel_diampu
          : String(rombel_diampu)
              .split(",")
              .map((r) => r.trim())
              .filter(Boolean)
        : [];

    const updatePayload: any = {
      nis_nip: String(nis_nip).trim(),
      full_name: full_name.trim(),
      role,
      rombel: role === "siswa" ? rombel?.trim() || null : null,
      mata_pelajaran: role === "guru" ? mata_pelajaran?.trim() || null : null,
      rombel_diampu: rombelArray,
      prestasi: prestasi?.trim() || null,
    };

    // Jika Admin mengisi password baru, enkripsi dan perbarui
    if (password && String(password).trim().length > 0) {
      const { data: hashed, error: hashErr } = await supabaseAdmin.rpc(
        "hash_user_password",
        { p_password: String(password).trim() }
      );
      if (hashErr || !hashed) {
        return NextResponse.json(
          { error: "Gagal mengenkripsi password baru." },
          { status: 500 }
        );
      }
      updatePayload.password_hash = hashed;
    }

    const { error: updateErr } = await supabaseAdmin
      .from("profiles")
      .update(updatePayload)
      .eq("id", id);

    if (updateErr) {
      return NextResponse.json(
        { error: "Gagal memperbarui data: " + updateErr.message },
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