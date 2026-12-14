import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AiImage } from "./claude";
import { AI } from "@/config/ai";

/** Stáhne fotky z úložiště (RLS hlídá, že patří organizaci) a připraví je pro AI. */
export async function loadImages(supabase: SupabaseClient, orgId: string, paths: string[]): Promise<AiImage[]> {
  const safe = paths.filter((p) => typeof p === "string" && p.startsWith(`${orgId}/`)).slice(0, AI.maxImages);
  const out: AiImage[] = [];
  for (const path of safe) {
    const { data, error } = await supabase.storage.from("files").download(path);
    if (error || !data) continue;
    const buf = Buffer.from(await data.arrayBuffer());
    const type = data.type === "image/png" || data.type === "image/webp" ? data.type : "image/jpeg";
    out.push({ mediaType: type, data: buf.toString("base64") });
  }
  return out;
}
