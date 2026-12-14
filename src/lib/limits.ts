import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PLANS, TRIAL } from "@/config/pricing";
import type { AccessState, Organization } from "@/lib/session";

/** Počet „skutečných“ protokolů (bez ukázkových a bez oprav – oprava je nová verze, ne nový protokol). */
function countQuery(supabase: SupabaseClient, orgId: string) {
  return supabase
    .from("protocols")
    .select("id", { count: "exact", head: true })
    .eq("org_id", orgId)
    .eq("is_demo", false)
    .is("previous_id", null);
}

/** Protokoly založené v tomto kalendářním měsíci. */
export async function monthlyProtocolCount(supabase: SupabaseClient, orgId: string) {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const { count } = await countQuery(supabase, orgId).gte("created_at", monthStart.toISOString());
  return count ?? 0;
}

const READ_ONLY = "Zkušební doba skončila nebo je účet v režimu jen pro čtení. Vyberte prosím tarif nebo dokupte protokol.";

/** Kontrola na serveru: smí organizace založit další protokol? */
export async function checkCanStartProtocol(supabase: SupabaseClient, org: Organization, access: AccessState) {
  if (!access.canCreate) return { ok: false as const, error: READ_ONLY };

  if (access.mode === "trial") {
    const { count } = await countQuery(supabase, org.id);
    if ((count ?? 0) >= TRIAL.protocolLimit && access.credits <= 0)
      return {
        ok: false as const,
        error: `Ve zkušební době lze vytvořit ${TRIAL.protocolLimit} protokolů a ty už máte. Vyberte prosím tarif nebo dokupte protokol.`,
      };
  }

  if (access.mode === "subscription" && org.plan === "start") {
    const limit = PLANS.start.monthlyLimit ?? Infinity;
    if ((await monthlyProtocolCount(supabase, org.id)) >= limit && access.credits <= 0)
      return { ok: false as const, error: `Tarif Start má ${limit} protokolů měsíčně a ty jsou vyčerpané. Přejděte prosím na Profi nebo dokupte protokol.` };
  }
  return { ok: true as const };
}

/**
 * Při podpisu: je protokol pokrytý tarifem / zkušební dobou, nebo se odečte zakoupený protokol?
 * - opravy (nové verze) a ukázkové protokoly jsou zdarma,
 * - předplatné kryje vše (u Start do měsíčního limitu),
 * - zkušební doba kryje prvních 10 protokolů založených během ní.
 */
export async function chargeAtSign(
  supabase: SupabaseClient,
  org: Organization,
  access: AccessState,
  protocol: { id: string; created_at: string; previous_id: string | null; is_demo?: boolean | null },
): Promise<"free" | "credit" | "blocked"> {
  if (protocol.previous_id || protocol.is_demo) return "free";

  if (access.mode === "subscription") {
    if (org.plan !== "start") return "free";
    const limit = PLANS.start.monthlyLimit ?? Infinity;
    const monthStart = new Date(protocol.created_at);
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const { count } = await countQuery(supabase, org.id)
      .gte("created_at", monthStart.toISOString())
      .lte("created_at", protocol.created_at);
    if ((count ?? 0) <= limit) return "free";
    return access.credits > 0 ? "credit" : "blocked";
  }

  // Založen ve zkušební době a patří mezi prvních 10?
  if (org.plan === "trial" && new Date(protocol.created_at) < new Date(org.trial_ends_at)) {
    const { count } = await countQuery(supabase, org.id).lte("created_at", protocol.created_at);
    if ((count ?? 0) <= TRIAL.protocolLimit) return "free";
  }
  return access.credits > 0 ? "credit" : "blocked";
}
