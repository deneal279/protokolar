"use server";

import { redirect } from "next/navigation";
import { deleteOrganization } from "@/lib/account";
import { stripe } from "@/lib/billing/stripe";
import { reportError } from "@/lib/errors";
import { getAppContext } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/server";

const PAGE = "/app/nastaveni/smazat";

/** Majitel smaže celou firmu. Musí opsat její název; předplatné se zruší hned. */
export async function deleteCompanyAction(fd: FormData) {
  const { supabase, org, role } = await getAppContext();
  if (role !== "owner") redirect(`${PAGE}?chyba=role`);
  if (String(fd.get("nazev") ?? "").trim().toLowerCase() !== org.name.trim().toLowerCase()) redirect(`${PAGE}?chyba=nazev`);

  if (org.stripe_subscription_id) {
    try {
      await stripe().subscriptions.cancel(org.stripe_subscription_id);
    } catch (e) {
      // Bez zrušení plateb data nemazat – zákazník by platil dál
      await reportError("Zrušení předplatného při mazání účtu", e);
      redirect(`${PAGE}?chyba=platby`);
    }
  }
  try {
    await deleteOrganization(createAdminClient(), org.id);
  } catch (e) {
    await reportError("Mazání účtu", e);
    redirect(`${PAGE}?chyba=mazani`);
  }
  await supabase.auth.signOut();
  redirect("/prihlaseni?ucet=smazan");
}

/** Uživatel smaže jen svůj účet. Protokoly zůstávají firmě. Jediný majitel musí smazat celou firmu. */
export async function deleteMyAccountAction() {
  const { supabase, user } = await getAppContext();
  const admin = createAdminClient();
  const { data: owned } = await admin.from("memberships").select("org_id").eq("user_id", user.id).eq("role", "owner");
  for (const { org_id } of owned ?? []) {
    const { count } = await admin.from("memberships").select("user_id", { count: "exact", head: true }).eq("org_id", org_id).eq("role", "owner").neq("user_id", user.id);
    if (!count) redirect(`${PAGE}?chyba=majitel`);
  }
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    await reportError("Mazání uživatele", error);
    redirect(`${PAGE}?chyba=mazani`);
  }
  await supabase.auth.signOut();
  redirect("/prihlaseni?ucet=smazan");
}
