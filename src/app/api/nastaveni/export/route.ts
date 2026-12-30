import { strToU8, Zip, ZipDeflate, ZipPassThrough } from "fflate";
import { pragueDate } from "@/lib/datetime";
import { getAppContext } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/server";
import { reportError } from "@/lib/errors";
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

  const tables: Record<string, Uint8Array> = {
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

  const inYear = withPdf
    ? protocols.filter((p) => p.pdf_path && String(p.inspection_date).startsWith(String(year)) && String(p.pdf_path).startsWith(`${org.id}/`))
    : [];
  const chosen = inYear.slice(0, EXPORT_LIMITS.maxPdfs);
  const skipped = inYear.length - chosen.length;
  const stamp = pragueDate();

  // ZIP se posílá po částech, jak vzniká – velikost pak není omezená a server drží v paměti jen pár PDF
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const zip = new Zip((err, chunk, final) => {
        if (err) return controller.error(err);
        controller.enqueue(chunk);
        if (final) controller.close();
      });
      const add = (name: string, data: Uint8Array, packed = false) => {
        const f = packed ? new ZipPassThrough(name) : new ZipDeflate(name, { level: 6 });
        zip.add(f);
        f.push(data, true);
      };
      try {
        for (const [name, data] of Object.entries(tables)) add(name, data);
        const admin = createAdminClient();
        const used = new Set<string>();
        const missing: string[] = [];
        for (let i = 0; i < chosen.length; i += 8) {
          const part = await Promise.all(
            chosen.slice(i, i + 8).map(async (p) => {
              const { data } = await admin.storage.from("files").download(p.pdf_path);
              return { p, bytes: data ? new Uint8Array(await data.arrayBuffer()) : null };
            }),
          );
          for (const { p, bytes } of part) {
            if (!bytes) {
              missing.push(String(p.number ?? p.id));
              continue;
            }
            let name = safeName(`${p.number ?? p.id}${p.version > 1 ? ` v${p.version}` : ""} ${p.clients?.name ?? ""}`);
            while (used.has(name)) name += "_";
            used.add(name);
            add(`pdf-${year}/${name}.pdf`, bytes, true);
          }
        }
        if (missing.length) await reportError("Export dat", `Chybí PDF u ${missing.length} protokolů.`);
        add(
          "CTENI.txt",
          strToU8(
            [
              `Export dat – ${org.name}`,
              `Vytvořeno: ${new Date().toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })}`,
              "",
              "Soubory .csv otevřete v Excelu (oddělovač středník, kódování UTF-8).",
              "Ukázková data nejsou součástí exportu.",
              withPdf ? `PDF protokolů za rok ${year}: složka pdf-${year}.` : "PDF protokolů nejsou součástí (zvolte rok).",
              skipped ? `Pozor: ${skipped} PDF se do jednoho exportu nevešlo – kontaktujte nás.` : "",
              missing.length ? `Pozor: nepodařilo se načíst PDF protokolů: ${missing.join(", ")}. Zkuste export znovu.` : "",
            ].join("\r\n"),
          ),
        );
        zip.end();
      } catch (e) {
        await reportError("Export dat", e);
        controller.error(e);
      }
    },
  });
  return new Response(body, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="export-${stamp}${withPdf ? `-pdf-${year}` : ""}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
