import { PLAN_FEATURES, type PlanId } from "@/config/pricing";

export type Feature = keyof (typeof PLAN_FEATURES)[PlanId];

/** Má organizace danou funkci? Účet jen pro čtení nemá žádnou. */
export function hasFeature(org: { plan: string }, canCreate: boolean, feature: Feature) {
  if (!canCreate) return false;
  return PLAN_FEATURES[org.plan as PlanId]?.[feature] ?? false;
}
