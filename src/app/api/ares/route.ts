import { NextResponse, type NextRequest } from "next/server";
import { apiContext, apiError, ApiError } from "@/lib/api";

/** Vyhledání firmy v ARES podle IČO (veřejné API Ministerstva financí). */
export async function GET(req: NextRequest) {
  try {
    await apiContext();
    const ico = (req.nextUrl.searchParams.get("ico") ?? "").replace(/\s/g, "");
    if (!/^\d{6,8}$/.test(ico)) throw new ApiError(400, "IČO má 8 číslic.");
    const padded = ico.padStart(8, "0");
    const res = await fetch(
      `https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/ekonomicke-subjekty/${padded}`,
      { headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000), next: { revalidate: 86400 } },
    ).catch(() => {
      throw new ApiError(502, "ARES teď neodpovídá. Vyplňte prosím údaje ručně.");
    });
    if (res.status === 404) throw new ApiError(404, "Firmu s tímto IČO jsme v ARES nenašli.");
    if (!res.ok) throw new ApiError(502, "ARES teď neodpovídá. Vyplňte prosím údaje ručně.");
    const j = await res.json();
    const s = j.sidlo ?? {};
    const house = [s.cisloDomovni, s.cisloOrientacni].filter(Boolean).join("/");
    const street = [s.nazevUlice ?? s.nazevCastiObce ?? s.nazevObce, house].filter(Boolean).join(" ");
    return NextResponse.json({
      ico: j.ico ?? padded,
      name: j.obchodniJmeno ?? "",
      dic: j.dic ?? null,
      street: street || null,
      city: s.nazevObce ?? null,
      zip: s.psc ? String(s.psc).replace(/^(\d{3})(\d{2})$/, "$1 $2") : null,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError")
      return NextResponse.json({ error: "ARES teď neodpovídá. Vyplňte prosím údaje ručně." }, { status: 504 });
    return apiError(err);
  }
}
