import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { apiContext, apiError, ApiError, requireCanCreate } from "@/lib/api";
import { runStructured } from "@/lib/ai/claude";
import { loadImages } from "@/lib/ai/images";
import { getTemplate } from "@/templates";

export const maxDuration = 120;

const body = z.object({
  template: z.string(),
  protocolId: z.string().uuid().nullish(),
  defectCodes: z.array(z.string()).max(10),
  note: z.string().max(2000).optional(),
  equipment: z.string().max(1000).optional(),
  paths: z.array(z.string()).max(4).optional(),
});

const schema = z.object({
  description: z.string(),
  measure: z.string(),
  confidence: z.enum(["high", "low"]),
});

/** AI navrhne formulaci závady a opatření. */
export async function POST(req: NextRequest) {
  try {
    const { supabase, user, org, access } = await apiContext();
    requireCanCreate(access);
    const input = body.parse(await req.json());
    const tpl = getTemplate(input.template);
    if (!tpl?.equipment) throw new ApiError(400, "Šablona nepodporuje závady.");

    const picked = tpl.equipment.defects.filter((d) => input.defectCodes.includes(d.code));
    const images = input.paths?.length ? await loadImages(supabase, org.id, input.paths) : [];
    const data = [
      input.equipment ? `Zařízení: ${input.equipment}` : "",
      picked.length ? `Vybrané typy závad: ${picked.map((d) => `${d.label} (obvyklé opatření: ${d.measure})`).join("; ")}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const result = await runStructured({
      purpose: "defect",
      system: tpl.ai.system,
      instruction:
        `${tpl.ai.defect}\n\nVraťte: description = popis závady do dokladu (1–2 věty), ` +
        `measure = doporučené opatření (1 věta), confidence = "low", pokud podklady nestačí.`,
      data,
      notes: input.note,
      images,
      schema,
      effort: "low",
      ctx: { orgId: org.id, userId: user.id, protocolId: input.protocolId },
    });
    return NextResponse.json(result);
  } catch (err) {
    return apiError(err);
  }
}
