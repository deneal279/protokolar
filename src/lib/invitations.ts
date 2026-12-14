import "server-only";
import { createAdminClient } from "@/lib/supabase/server";

export type InvitationInfo = { id: string; email: string; role: string; orgId: string; orgName: string; expired: boolean; accepted: boolean };

/** Načte pozvánku podle jejího (nehádatelného) ID. Jen pro zobrazení a přijetí. */
export async function loadInvitation(id: string): Promise<InvitationInfo | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  try {
    const admin = createAdminClient();
    const { data } = await admin.from("invitations").select("id, email, role, org_id, expires_at, accepted_at, organizations(name)").eq("id", id).maybeSingle();
    if (!data) return null;
    const d = data as unknown as { id: string; email: string; role: string; org_id: string; expires_at: string; accepted_at: string | null; organizations: { name: string } | null };
    return { id: d.id, email: d.email, role: d.role, orgId: d.org_id, orgName: d.organizations?.name ?? "", expired: new Date(d.expires_at) < new Date(), accepted: !!d.accepted_at };
  } catch {
    return null;
  }
}
