export type ItemResult = "ok" | "defect" | "retired" | "missing";

export interface Defect {
  code: string;
  label: string;
  description: string;
  measure: string;
  deadline?: string | null;
  photoIds?: string[];
}

export interface FieldMeta {
  confidence: "high" | "low";
  source: string | null;
  /** Technik pole potvrdil/upravil. */
  confirmed?: boolean;
}

export interface ProtocolItem {
  id: string;
  equipment_id: string | null;
  position: number;
  result: ItemResult | null;
  data: Record<string, unknown>;
  ai_meta: Record<string, FieldMeta>;
  defects: Defect[];
  note: string | null;
}

export interface Protocol {
  id: string;
  org_id: string;
  template: string;
  status: "draft" | "signed" | "sent";
  number: string;
  client_id: string | null;
  site_id: string | null;
  job_id?: string | null;
  technician_id: string | null;
  data: Record<string, unknown>;
  ai_meta: Record<string, FieldMeta>;
  snapshot: ProtocolSnapshot | null;
  inspection_date: string;
  next_due_date: string | null;
  customer_absent: boolean;
  customer_absent_note: string | null;
  version: number;
  previous_id: string | null;
  pdf_path: string | null;
  signed_at: string | null;
  sent_at: string | null;
  sent_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface Party {
  name: string;
  ico?: string | null;
  dic?: string | null;
  street?: string | null;
  city?: string | null;
  zip?: string | null;
  email?: string | null;
  phone?: string | null;
  web?: string | null;
  contact_person?: string | null;
}

/** Údaje zamrazené při podpisu (aby PDF zůstalo stejné i po změně firmy/klienta). */
export interface ProtocolSnapshot {
  company: Party & { logo_path?: string | null; pdf_color?: string | null; pdf_footer?: string | null };
  technician: { name: string; certificate: string | null; email?: string | null; phone?: string | null };
  client: Party | null;
  site: { name: string; street?: string | null; city?: string | null; zip?: string | null } | null;
  signatures: { role: "technician" | "customer"; name: string | null; path: string; signed_at: string }[];
}
