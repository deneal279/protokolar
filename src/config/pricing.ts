/**
 * CENÍK – jediné místo, odkud čte landing page, stránka ceníku i Stripe.
 * Ceny jsou v Kč BEZ DPH (provozovatel zatím není plátce DPH → koncová cena = tato cena).
 */
export type PlanId = "trial" | "single" | "start" | "profi" | "team";

export interface Plan {
  id: PlanId;
  name: string;
  audience: string;
  /** Cena za měsíc v Kč (u předplatného). */
  monthly?: number;
  /** Max. protokolů za měsíc (undefined = neomezeně). */
  monthlyLimit?: number;
  /** Fair use – po překročení upozornění (ne blokace). */
  fairUse?: number;
  includedUsers: number;
  extraUserMonthly?: number;
  features: string[];
  recommended?: boolean;
}

/** Roční platba = 10 měsíců (2 měsíce zdarma). */
export const YEARLY_MONTHS_PAID = 10;

/** Zkušební verze; `users` = kolik lidí si může vyzkoušet tým. */
export const TRIAL = { days: 14, protocolLimit: 10, users: 3 } as const;

export const SINGLE = {
  perProtocol: 149,
  /** Platnost jednotlivě koupeného protokolu (technické rozhodnutí, stejně jako balíček). */
  perProtocolValidityMonths: 12,
  pack: { count: 5, price: 590, validityMonths: 12 },
} as const;

/** Po neúspěšné platbě předplatného: kolik dní ještě lze tvořit protokoly, než účet přejde do režimu jen pro čtení. */
export const PAST_DUE_GRACE_DAYS = 7;

export const PLANS: Record<Exclude<PlanId, "trial" | "single">, Plan> = {
  start: {
    id: "start",
    name: "Start",
    audience: "Začínající nebo sezónní technik",
    monthly: 290,
    monthlyLimit: 30,
    includedUsers: 1,
    features: ["1 uživatel", "30 protokolů měsíčně", "Všech 5 šablon", "Vlastní logo v PDF", "Archiv protokolů"],
  },
  profi: {
    id: "profi",
    name: "Profi",
    audience: "Samostatný technik na plný úvazek",
    monthly: 590,
    fairUse: 300,
    includedUsers: 1,
    recommended: true,
    features: [
      "1 uživatel",
      "Neomezeně protokolů (fair use 300/měs.)",
      "Evidence klientů a zařízení",
      "Automatické připomínky klientům",
      "Plánovač zakázek",
    ],
  },
  team: {
    id: "team",
    name: "Tým",
    audience: "Firmy s více techniky",
    monthly: 1290,
    fairUse: 300,
    includedUsers: 3,
    extraUserMonthly: 290,
    features: ["Vše z Profi", "3 uživatelé v ceně, další 290 Kč/měs.", "Společný archiv", "Role majitel / technik", "Přehled práce týmu"],
  },
};

export const PLAN_LABEL: Record<PlanId, string> = {
  trial: "Zkušební doba",
  single: "Jednorázově",
  start: "Start",
  profi: "Profi",
  team: "Tým",
};

export const yearlyPrice = (monthly: number) => monthly * YEARLY_MONTHS_PAID;

export const formatCzk = (n: number) =>
  new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 }).format(n);

/**
 * Funkce podle tarifu (vynucuje server). Odpovídá seznamu funkcí v PLANS.
 * Zkušební verze má vše, aby šlo vyzkoušet.
 */
export const PLAN_FEATURES: Record<PlanId, { clientReminders: boolean; planner: boolean }> = {
  trial: { clientReminders: true, planner: true },
  single: { clientReminders: false, planner: false },
  start: { clientReminders: false, planner: false },
  profi: { clientReminders: true, planner: true },
  team: { clientReminders: true, planner: true },
};
