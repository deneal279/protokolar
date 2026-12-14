import { zipSync, strToU8 } from "fflate";
import { getAppContext } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/server";
import { EXPORT_LIMITS, safeName, toCsv } from "@/lib/export";
import { TEMPLATES, type TemplateSlug } from "@/templates/registry";

export const maxDuration = 60;

const RESULT: Record<string, string> = { ok: "v pořádku", defect: "závada", retired: "vyřazeno", missing: "chybí" };
const STATUS: Record<string, string> = { draft: "rozpracovaný", signed: "podepsaný", sent: "odeslaný" };

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

/** Načte všechny řádky (Supabase vrací max. 1000 najednou). */
async function all(query: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: unknown }>): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await query(from, from + 999);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}

/** Export dat firmy jako ZIP: tabulky CSV (vše) + PDF protokolů za zvolený rok. Jen majitel. */
export async function GET(req: Request) {
  const { supabase, org, role } = await getAppContext();
  if (role !== "owner") return new Response("Export může stáhnout jen majitel.", { status: 403 });
  const url = new URL(req.url);
  const year = Number(url.searchParams.get("rok"));
  const withPdf = url.searchParams.get("pdf") === "1" && Number.isInteger(year) && year > 2000 && year < 3000;

  const [clients, sites, equipment, protocols, items] = await Promise.all([
    all((a, b) => supabase.from("clients").select("*").eq("is_demo", false).order("name").range(a, b)),
    all((a, b) => supabase.from("sites").select("*, clients(name)").order("name").range(a, b)),
    all((a, b) => supabase.from("equipment").select("*, sites(name)").order("site_id").order("position").range(a, b)),
    all((a, b) => supabase.from("protocols").select("*, clients(name), sites(name)").eq("is_demo", false).order("inspection_date").range(a, b)),
    all((a, b) => supabase.from("protocol_items").select("*, protocols!inner(number, is_demo)").eq("protocols.is_demo", false).order("protocol_id").order("position").range(a, b)),
  ]);
  const tpl = (s: string) => TEMPLATES[s as TemplateSlug]?.name ?? s;

  const files: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = {
    "klienti.csv": strToU8(toCsv([["name", "Název"], ["kind", "Typ"], ["ico", "IČO"], ["dic", "DIČ"], ["contact_person", "Kontaktní osoba"], ["email", "E-mail"], ["phone", "Telefon"], ["street", "Ulice"], ["city", "Obec"], ["zip", "PSČ"], ["note", "Poznámka"], ["reminders_opt_out", "Nechce připomínky"], ["id", "ID"]],
      clients.map((c) => ({ ...c, kind: c.kind === "person" ? "osoba" : "firma", reminders_opt_out: c.reminders_opt_out ? "ano" : "" })))),
    "objekty.csv": strToU8(toCsv([["client", "Klient"], ["name", "Objekt"], ["street", "Ulice"], ["city", "Obec"], ["zip", "PSČ"], ["note", "Poznámka"], ["id", "ID"], ["client_id", "ID klienta"]],
      sites.map((s) => ({ ...s, client: s.clients?.name })))),
    "zarizeni.csv": strToU8(toCsv([["site", "Objekt"], ["template", "Obor"], ["kind", "Druh"], ["inventory_no", "Evid. číslo"], ["location", "Umístění"], ["active", "Aktivní"], ["data", "Údaje (JSON)"], ["id", "ID"], ["site_id", "ID objektu"]],
      equipment.map((e) => ({ ...e, site: e.sites?.name, template: tpl(e.template), active: e.active ? "ano" : "ne" })))),
    "protokoly.csv": strToU8(toCsv([["number", "Číslo"], ["template", "Obor"], ["status", "Stav"], ["inspection_date", "Datum kontroly"], ["next_due_date", "Příští kontrola"], ["client", "Klient"], ["site", "Objekt"], ["signed_at", "Podepsáno"], ["sent_to", "Odesláno na"], ["version", "Verze"], ["data", "Údaje (JSON)"], ["id", "ID"]],
      protocols.map((p) => ({ ...p, template: tpl(p.template), status: STATUS[p.status] ?? p.status, client: p.clients?.name, site: p.sites?.name })))),
    "polozky.csv": strToU8(toCsv([["number", "Číslo protokolu"], ["position", "Pořadí"], ["result", "Výsledek"], ["defects", "Závady (JSON)"], ["note", "Poznámka"], ["data", "Údaje (JSON)"], ["protocol_id", "ID protokolu"], ["equipment_id", "ID zařízení"]],
      items.map((i) => ({ ...i, number: i.protocols?.number, result: i.result ? RESULT[i.result] ?? i.result : "" })))),
  };

  let skipped = 0;
  if (withPdf) {
    const inYear = protocols.filter((p) => p.pdf_path && String(p.inspection_date).startsWith(String(year)) && String(p.pdf_path).startsWith(`${org.id}/`));
    const chosen = inYear.slice(0, EXPORT_LIMITS.maxPdfs);
    skipped = inYear.length - chosen.length;
    const admin = createAdminClient();
    const used = new Set<string>();
    for (let i = 0; i < chosen.length; i += 8) {
      await Promise.all(
        chosen.slice(i, i + 8).map(async (p) => {
          const { data } = await admin.storage.from("files").download(p.pdf_path);
          if (!data) return;
          let name = safeName(`${p.number ?? p.id} ${p.clients?.name ?? ""}`);
          while (used.has(name)) name += "_";
          used.add(name);
          files[`pdf-${year}/${name}.pdf`] = [new Uint8Array(await data.arrayBuffer()), { level: 0 }];
        }),
      );
    }
  }
  files["CTENI.txt"] = strToU8(
    [
      `Export dat – ${org.name}`,
      `Vytvořeno: ${new Date().toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })}`,
      "",
      "Soubory .csv otevřete v Excelu (oddělovač středník, kódování UTF-8).",
      "Ukázková data nejsou součástí exportu.",
      withPdf ? `PDF protokolů za rok ${year}: složka pdf-${year}.` : "PDF protokolů nejsou součástí (zvolte rok).",
      skipped ? `Pozor: ${skipped} PDF se do jednoho exportu nevešlo – kontaktujte nás.` : "",
    ].join("\r\n"),
  );

  const zip = zipSync(files, { level: 6 });
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(new Blob([zip as BlobPart]), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="export-${stamp}${withPdf ? `-pdf-${year}` : ""}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
