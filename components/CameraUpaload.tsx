"use client";
import React, { useState } from "react";
import { Camera, Image as ImageIcon, CheckCircle } from "lucide-react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

interface CameraUploadProps {
  onUploadSuccess: (url: string) => void;
}

export default function CameraUpload({ onUploadSuccess }: CameraUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setPreview(URL.createObjectURL(file));

    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `tugas-siswa/${fileName}`;

    const { error } = await supabase.storage
      .from("lms-uploads")
      .upload(filePath, file);

    if (!error) {
      const { data } = supabase.storage.from("lms-uploads").getPublicUrl(filePath);
      onUploadSuccess(data.publicUrl);
    } else {
      alert("Gagal mengunggah gambar: " + error.message);
    }
    setUploading(false);
  };

  return (
    <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 bg-slate-50">
      <div className="flex flex-wrap gap-3">
        {/* Tombol Buka Kamera Langsung */}
        <label className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg cursor-pointer hover:bg-blue-700 text-sm font-medium">
          <Camera className="w-4 h-4" />
          Ambil Foto Kamera
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {/* Tombol Pilih dari Galeri */}
        <label className="flex items-center gap-2 px-4 py-2 bg-slate-700 text-white rounded-lg cursor-pointer hover:bg-slate-800 text-sm font-medium">
          <ImageIcon className="w-4 h-4" />
          Pilih dari Galeri
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>

      {uploading && <p className="text-xs text-blue-600 mt-2">Mengunggah gambar ke server...</p>}
      
      {preview && !uploading && (
        <div className="mt-3 relative inline-block">
          <img src={preview} alt="Pratinjau Tugas" className="h-32 rounded-lg border object-cover" />
          <span className="flex items-center gap-1 text-xs text-emerald-600 mt-1 font-medium">
            <CheckCircle className="w-3.5 h-3.5" /> Gambar siap dikirim
          </span>
        </div>
      )}
    </div>
  );
}