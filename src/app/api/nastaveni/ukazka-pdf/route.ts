import type { NextRequest } from "next/server";
import { apiContext, apiError } from "@/lib/api";
import { renderSamplePdf } from "@/lib/pdf/render";

/** Ukázkový protokol s logem, barvou a patičkou firmy. */
export async function GET(req: NextRequest) {
  try {
    const { supabase, org } = await apiContext();
    const pdf = await renderSamplePdf(supabase, org, req.nextUrl.searchParams.get("obor") ?? "hasicske-pristroje");
    return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="ukazka.pdf"', "Cache-Control": "no-store" } });
  } catch (e) {
    return apiError(e);
  }
}
