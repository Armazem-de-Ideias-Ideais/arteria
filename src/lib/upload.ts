"use client";
import { supabaseBrowser } from "./supabase/client";

/** Reduz a imagem (máx. 1600px, JPEG) e envia para o bucket público "covers". */
export async function uploadImage(file: File, userId: string, maxSide = 1600): Promise<string> {
  const blob = await resize(file, maxSide);
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const sb = supabaseBrowser();
  const { error } = await sb.storage.from("covers").upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return sb.storage.from("covers").getPublicUrl(path).data.publicUrl;
}

async function resize(file: File, maxSide: number): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res) => canvas.toBlob((b) => res(b || file), "image/jpeg", 0.85));
}

/** Busca coordenadas de um endereço (OpenStreetMap / Nominatim). */
export async function geocode(q: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(q)}`, {
      headers: { "Accept-Language": "pt-BR" },
    });
    const j = (await r.json()) as { lat: string; lon: string }[];
    return j[0] ? { lat: +j[0].lat, lng: +j[0].lon } : null;
  } catch {
    return null;
  }
}
