"use client";

import { createClient } from "@/lib/supabase/client";

/** Zmenší fotku v telefonu (max. 1600 px, JPEG ~80 %) – rychlé nahrání i na slabém signálu. */
export async function compressImage(file: Blob, maxSide = 1600, quality = 0.8) {
  const bitmap = await createImageBitmap(file).catch(() => null);
  let width: number, height: number;
  let source: CanvasImageSource;
  if (bitmap) {
    width = bitmap.width;
    height = bitmap.height;
    source = bitmap;
  } else {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = URL.createObjectURL(file);
    });
    width = img.naturalWidth;
    height = img.naturalHeight;
    source = img;
  }
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(source, 0, 0, w, h);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/jpeg", quality),
  );
  return { blob, width: w, height: h };
}

/** Nahraje soubor do úložiště organizace. Při výpadku signálu zkusí znovu. */
export async function uploadFile(path: string, blob: Blob, contentType: string) {
  const supabase = createClient();
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { error } = await supabase.storage.from("files").upload(path, blob, { contentType, upsert: false });
    if (!error) return path;
    lastError = error;
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
  throw lastError;
}

export function randomId() {
  return crypto.randomUUID();
}
