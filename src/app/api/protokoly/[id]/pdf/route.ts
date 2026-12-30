import { NextResponse, type NextRequest } from "next/server";
import { apiContext, apiError, ApiError } from "@/lib/api";
import { buildSnapshot, renderProtocolPdf } from "@/lib/pdf/render";
import { draftPdfPath } from "@/lib/pdf/paths";
import { createAdminClient } from "@/lib/supabase/server";
import type { Protocol } from "@/lib/protocol/types";

export const maxDuration = 60;

/** PDF protokolu: podepsaný = uložený soubor, rozpracovaný = náhled s vodoznakem. */
export async function GET(req: NextRequest, { params }: RouteContext<"/api/protokoly/[id]/pdf">) {
  try {
    const { id } = await params;
    const { supabase } = await apiContext();
    const { data: protocol } = await supabase.from("protocols").select("*").eq("id", id).maybeSingle<Protocol>();
    if (!protocol) throw new ApiError(404, "Protokol nenalezen.");

    // PDF s fotkami může mít víc než 4,5 MB, což přes server neprojde →
    // prohlížeč si ho stáhne rovnou z úložiště přes odkaz s krátkou platností.
    const admin = createAdminClient();
    let path = protocol.pdf_path;
    if (protocol.status === "draft" || !path) {
      const snapshot = await buildSnapshot(supabase, protocol);
      const pdf = await renderProtocolPdf(supabase, protocol, { snapshot, draft: true });
      path = draftPdfPath(protocol.org_id, protocol.id);
      const { error } = await admin.storage.from("files").upload(path, pdf, { contentType: "application/pdf", upsert: true, cacheControl: "0" });
      if (error) throw error;
    }
    const name = `protokol-${protocol.number.replace(/\W+/g, "-")}.pdf`;
    const { data } = await admin.storage
      .from("files")
      .createSignedUrl(path, 300, req.nextUrl.searchParams.has("stahnout") ? { download: name } : undefined);
    if (!data) throw new ApiError(404, "PDF nenalezeno.");
    return NextResponse.redirect(data.signedUrl, { status: 302, headers: { "cache-control": "private, no-store" } });
  } catch (err) {
    return apiError(err);
  }
}
