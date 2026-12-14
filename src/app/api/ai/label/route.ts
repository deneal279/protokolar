import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { apiContext, apiError, ApiError, requireCanCreate } from "@/lib/api";
import { runStructured } from "@/lib/ai/claude";
import { loadImages } from "@/lib/ai/images";
import { coerceAiValue, describeFields, fieldsSchema } from "@/lib/ai/fields";
import { getTemplate } from "@/templates";

export const maxDuration = 120;

const body = z.object({
  template: z.string(),
  protocolId: z.string().uuid().nullish(),
  paths: z.array(z.string()).min(1).max(6),
  notes: z.string().max(4000).optional(),
});

/** AI přečte údaje ze štítku zařízení na fotkách. */
export async function POST(req: NextRequest) {
  try {
    const { supabase, user, org, access } = await apiContext();
    requireCanCreate(access);
    const input = body.parse(await req.json());
    const tpl = getTemplate(input.template);
    if (!tpl?.equipment || !tpl.ai.label) throw new ApiError(400, "Tato šablona nepodporuje čtení štítků.");

    const images = await loadImages(supabase, org.id, input.paths);
    if (!images.length) throw new ApiError(400, "Fotku se nepodařilo načíst. Zkuste ji nahrát znovu.");

    const fields = tpl.equipment.fields;
    const result = await runStructured({
      purpose: "label",
      system: tpl.ai.system,
      instruction: `${tpl.ai.label}\n\nPole k vyplnění:\n${describeFields(fields)}`,
      notes: input.notes,
      images,
      schema: fieldsSchema(fields),
      effort: "low",
      ctx: { orgId: org.id, userId: user.id, protocolId: input.protocolId },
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
