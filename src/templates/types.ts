import type { TemplateMeta } from "./registry";

export type FieldType = "text" | "textarea" | "number" | "date" | "select" | "checkbox";

export interface FieldOption {
  value: string;
  label: string;
}

/** Jedno pole formuláře / protokolu. */
export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: FieldOption[];
  required?: boolean;
  placeholder?: string;
  help?: string;
  unit?: string;
  /** Pokyn pro AI, co do pole patří (povolené hodnoty, formát). */
  ai?: string;
  /** Smí pole vyplnit AI? (výchozí ano) */
  aiFillable?: boolean;
  /** Odborná/právní poznámka k ověření [OVĚŘIT]. Zobrazuje se jen v konfiguraci. */
  verify?: string;
  /** Na širokém displeji půl řádku. */
  half?: boolean;
  /** Zobrazit v tabulce PDF / souhrnu. */
  inTable?: boolean;
}

export interface SectionDef {
  key: string;
  title: string;
  description?: string;
  fields: FieldDef[];
}

export interface ResultOption {
  value: "ok" | "defect" | "retired" | "missing";
  label: string;
  short: string;
  tone: "ok" | "warn" | "danger" | "muted";
}

export interface DefectOption {
  code: string;
  label: string;
  /** Výchozí doporučené opatření. */
  measure: string;
}

/** Šablony, kde se kontroluje řada zařízení (např. hasicí přístroje). */
export interface EquipmentConfig {
  singular: string;
  plural: string;
  /** Parametry zařízení (čte je AI ze štítku). */
  fields: FieldDef[];
  /** Klíč pole, které se ukazuje jako hlavní popisek zařízení v seznamu. */
  titleFields: string[];
  results: ResultOption[];
  defects: DefectOption[];
}

export interface TemplateConfig {
  meta: TemplateMeta;
  /** equipment = kontrola řady zařízení; sections = formulář po sekcích; rooms = po místnostech */
  mode: "equipment" | "sections" | "rooms";
  /** Popis pole s číslem osvědčení technika. */
  certificateLabel: string;
  /** Pole protokolu (souhrn, závěr, …) po sekcích. */
  sections: SectionDef[];
  equipment?: EquipmentConfig;
  ai: {
    /** Role a styl pro AI. */
    system: string;
    /** Pokyn ke čtení štítku zařízení. */
    label?: string;
    /** Pokyn k formulaci závady. */
    defect?: string;
    /** Pokyn k vyplnění polí protokolu z poznámek a fotek. */
    fill?: string;
  };
  pdf: {
    title: string;
    /** Právní/odborný odkaz uvedený pod nadpisem [OVĚŘIT]. */
    legalBasis?: string;
    /** Prohlášení nad podpisy. */
    declaration?: string;
  };
  nextDue: {
    months: number | null;
    remindClientDaysBefore: number;
    remindTechnicianDaysBefore: number;
  };
  /** E-mail k protokolu (předmět a text, lze změnit v Nastavení). */
  email: { subject: string; body: string };
}
