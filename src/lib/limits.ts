import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PLANS, TRIAL } from "@/config/pricing";
import { accessState, type Organization } from "@/lib/session";

/** Kontrola na serveru: smí organizace založit další protokol? */
export async function checkCanStartProtocol(supabase: SupabaseClient, org: Organization) {
  const access = accessState(org);
  if (!access.canCreate) {
    return { ok: false as const, error: "Zkušební doba skončila nebo je účet v režimu jen pro čtení. Vyberte prosím tarif." };
  }
  if (org.plan === "trial") {
    const { count } = await supabase
      .from("protocols")
      .select("id", { count: "exact", head: true })
      .eq("org_id", org.id)
      .eq("is_demo", false)
      .is("previous_id", null);
    if ((count ?? 0) >= TRIAL.protocolLimit) {
      return {
        ok: false as const,
        error: `Ve zkušební době lze vytvořit ${TRIAL.protocolLimit} protokolů a ty už máte. Pro další vyberte prosím tarif.`,
      };
    }
  }
  if (org.plan === "start") {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const { count } = await supabase
      .from("protocols")
      .select("id", { count: "exact", head: true })
      .eq("org_id", org.id)
      .eq("is_demo", false)
      .is("previous_id", null)
      .gte("created_at", monthStart.toISOString());
    const limit = PLANS.start.monthlyLimit ?? Infinity;
    if ((count ?? 0) >= limit) {
      return { ok: false as const, error: `Tarif Start má ${limit} protokolů měsíčně a ty jsou vyčerpané. Přejděte prosím na Profi.` };
    }
  }
  return { ok: true as const };
}
