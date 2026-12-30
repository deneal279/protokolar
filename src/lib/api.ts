import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { reportError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { accessState, loadCredits, type Organization } from "@/lib/session";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Přihlášený uživatel + organizace pro API (bez přesměrování). */
export async function apiContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new ApiError(401, "Nejste přihlášeni. Přihlaste se prosím znovu.");
  const { data: profile } = await supabase.from("profiles").select("current_org_id").eq("id", user.id).single();
  const { data: memberships } = await supabase.from("memberships").select("org_id, role").eq("user_id", user.id);
  const m = memberships?.find((x) => x.org_id === profile?.current_org_id) ?? memberships?.[0];
  if (!m) throw new ApiError(403, "Nemáte přístup k žádné firmě.");
  const { data: org } = await supabase.from("organizations").select("*").eq("id", m.org_id).single<Organization>();
  if (!org) throw new ApiError(403, "Firma nenalezena.");
  return { supabase, user, org, role: m.role as "owner" | "technician", access: accessState(org, await loadCredits(supabase, org.id)) };
}

export function requireCanCreate(access: ReturnType<typeof accessState>) {
  if (!access.canCreate)
    throw new ApiError(402, "Účet je v režimu jen pro čtení. Pro další práci vyberte prosím tarif.");
}

export async function apiError(err: unknown) {
  if (err instanceof ApiError) return NextResponse.json({ error: err.message }, { status: err.status });
  const userMessage = (err as { userMessage?: string })?.userMessage;
  if (userMessage) return NextResponse.json({ error: userMessage }, { status: 502 });
  if (err instanceof ZodError) return NextResponse.json({ error: "Neplatný požadavek. Obnovte prosím stránku." }, { status: 400 });
  await reportError("Server (API)", err);
  return NextResponse.json({ error: "Něco se nepovedlo. Zkuste to prosím znovu." }, { status: 500 });
}
