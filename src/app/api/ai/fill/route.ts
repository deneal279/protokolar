import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { apiContext, apiError, ApiError, requireCanCreate } from "@/lib/api";
import { runStructured } from "@/lib/ai/claude";
import { loadImages } from "@/lib/ai/images";
import { coerceAiValue, describeFields, fieldsSchema } from "@/lib/ai/fields";
import { getTemplate } from "@/templates";
import { summarizeItems } from "@/lib/protocol/summary";

export const maxDuration = 300;

const body = z.object({
  protocolId: z.string().uuid(),
  notes: z.string().max(8000).optional(),
  paths: z.array(z.string()).max(6).optional(),
});

/** AI vyplní pole protokolu (závěr, doporučení, popisy…) z poznámek, fotek a výsledků. */
export async function POST(req: NextRequest) {
  try {
    const { supabase, user, org, access } = await apiContext();
    requireCanCreate(access);
    const input = body.parse(await req.json());

    const { data: protocol } = await supabase
      .from("protocols")
      .select("id, template, status, data")
      .eq("id", input.protocolId)
      .single();
    if (!protocol) throw new ApiError(404, "Protokol nenalezen.");
    if (protocol.status !== "draft") throw new ApiError(409, "Podepsaný protokol už nelze měnit.");
    const tpl = getTemplate(protocol.template);
    if (!tpl) throw new ApiError(400, "Neznámá šablona.");

    const fields = tpl.sections.flatMap((s) => s.fields);
    let data = "";
    if (tpl.mode === "equipment") {
      const { data: items } = await supabase
        .from("protocol_items")
        .select("position, result, data, defects, note")
        .eq("protocol_id", protocol.id)
        .order("position");
      data = summarizeItems(tpl, items ?? []);
    }
    const images = input.paths?.length ? await loadImages(supabase, org.id, input.paths) : [];

    const result = await runStructured({
      purpose: "fill",
      system: tpl.ai.system,
      instruction: `${tpl.ai.fill}\n\nPole k vyplnění:\n${describeFields(fields)}`,
      data,
      notes: input.notes,
      images,
      schema: fieldsSchema(fields),
      effort: "medium",
      ctx: { orgId: org.id, userId: user.id, protocolId: protocol.id },
    });

    const out: Record<string, { value: unknown; confidence: "high" | "low"; source: string | null }> = {};
    for (const f of fields) {
      const r = (result as Record<string, { value: string | null; confidence: "high" | "low"; source: string | null }>)[f.key];
      if (!r) continue;
      const value = coerceAiValue(f, r.value);
      out[f.key] = { value, confidence: value == null ? "low" : r.confidence, source: r.source };
    }
    return NextResponse.json({ fields: out });
  } catch (err) {
    return apiError(err);
  }
}
