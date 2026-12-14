/**
 * Vygeneruje ukázkové PDF protokoly všech oborů (fiktivní data):
 * `npx tsx scripts/sample-pdf.tsx [složka]` → public/ukazky/<obor>.pdf
 */
import fs from "node:fs";
import path from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import { ProtocolPdf } from "../src/lib/pdf/protocol-pdf";
import { availableTemplates } from "../src/templates";
import { demoSnapshot } from "../src/lib/demo/data";
import { SAMPLES } from "../src/lib/demo/samples";

async function main() {
  const dir = process.argv[2] ?? "public/ukazky";
  fs.mkdirSync(dir, { recursive: true });
  for (const tpl of availableTemplates()) {
    const s = SAMPLES[tpl.meta.slug];
    const snap = demoSnapshot();
    const buf = await renderToBuffer(
      ProtocolPdf({
        tpl,
        number: "2026/0042",
        version: 1,
        inspectionDate: "2026-12-10",
        nextDueDate: s.nextDue,
        data: s.data,
        items: s.items.map((it, i) => ({ ...it, id: `demo-${i}` })),
        snapshot: { ...snap, client: { ...snap.client, ...s.client }, site: s.site },
        customerAbsent: false,
        customerAbsentNote: null,
        signatures: [],
        photos: [],
      }),
    );
    const out = path.join(dir, `${tpl.meta.slug}.pdf`);
    fs.writeFileSync(out, buf);
    console.log("PDF:", out, buf.length, "B");
  }
}
main();
