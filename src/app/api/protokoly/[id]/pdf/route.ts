import { NextResponse, type NextRequest } from "next/server";
import { apiContext, apiError, ApiError } from "@/lib/api";
import { buildSnapshot, renderProtocolPdf } from "@/lib/pdf/render";
import type { Protocol } from "@/lib/protocol/types";

export const maxDuration = 60;

/** PDF protokolu: podepsaný = uložený soubor, rozpracovaný = náhled s vodoznakem. */
export async function GET(req: NextRequest, { params }: RouteContext<"/api/protokoly/[id]/pdf">) {
  try {
    const { id } = await params;
    const { supabase } = await apiContext();
    const { data: protocol } = await supabase.from("protocols").select("*").eq("id", id).maybeSingle<Protocol>();
    if (!protocol) throw new ApiError(404, "Protokol nenalezen.");

    let pdf: Buffer;
    if (protocol.status !== "draft" && protocol.pdf_path) {
      const { data } = await supabase.storage.from("files").download(protocol.pdf_path);
      if (!data) throw new ApiError(404, "PDF nenalezeno.");
      pdf = Buffer.from(await data.arrayBuffer());
    } else {
      const snapshot = await buildSnapshot(supabase, protocol);
      pdf = await renderProtocolPdf(supabase, protocol, { snapshot, draft: true });
    }
    const name = `protokol-${protocol.number.replace(/\W+/g, "-")}.pdf`;
    const download = req.nextUrl.searchParams.has("stahnout");
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `${download ? "attachment" : "inline"}; filename="${name}"`,
        "cache-control": "private, no-store",
      },
    });
  } catch (err) {
    return apiError(err);
  }
}
