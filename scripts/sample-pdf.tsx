/**
 * Vygeneruje ukázkový PDF protokol (fiktivní data) – `npx tsx scripts/sample-pdf.tsx [výstup.pdf]`.
 */
import fs from "node:fs";
import { renderToBuffer } from "@react-pdf/renderer";
import { ProtocolPdf } from "../src/lib/pdf/protocol-pdf";
import tpl from "../src/templates/hasicske-pristroje";
import { demoSnapshot, demoItems } from "../src/lib/demo/data";

async function main() {
  const out = process.argv[2] ?? "public/ukazky/hasicske-pristroje.pdf";
  const buf = await renderToBuffer(
    ProtocolPdf({
      tpl,
      number: "2026/0042",
      version: 1,
      inspectionDate: "2026-12-10",
      nextDueDate: "2027-12-10",
      data: {
        zaver: "Provozuschopných: 5 ks. Neprovozuschopné: 1 ks – č. 4 (Sklad, u vrat).",
        doporuceni: "U přístroje č. 4 provést opravu a znovu naplnit, případně nahradit novým přístrojem P6 (34A 233B C).",
      },
      items: demoItems(),
      snapshot: demoSnapshot(),
      customerAbsent: false,
      customerAbsentNote: null,
      signatures: [],
      photos: [],
    }),
  );
  fs.mkdirSync(require("node:path").dirname(out), { recursive: true });
  fs.writeFileSync(out, buf);
  console.log("PDF:", out, buf.length, "B");
}
main();
