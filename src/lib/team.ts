import { PLANS, TRIAL } from "@/config/pricing";
import type { Organization } from "@/lib/access";

/** Kolik uživatelů smí firma mít podle tarifu. */
export function seatLimit(org: Pick<Organization, "plan" | "seats">) {
  if (org.plan === "team") return Math.max(org.seats ?? 0, PLANS.team.includedUsers);
  if (org.plan === "trial") return TRIAL.users;
  if (org.plan === "start" || org.plan === "profi") return PLANS[org.plan].includedUsers;
  return 1;
}
