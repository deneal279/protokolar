import path from "node:path";
import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { APP } from "@/config/app";
import type { TemplateConfig } from "@/templates/types";
import type { Defect, ProtocolItem, ProtocolSnapshot } from "@/lib/protocol/types";
import { countResults, itemLabel, resultsSummary } from "@/lib/protocol/summary";
import type { FieldDef } from "@/templates/types";

const FONT_DIR = path.join(process.cwd(), "src/lib/pdf/fonts");
Font.register({
  family: "Inter",
  fonts: [
    { src: path.join(FONT_DIR, "Inter_400Regular.ttf") },
    { src: path.join(FONT_DIR, "Inter_400Regular_Italic.ttf"), fontStyle: "italic" },
    { src: path.join(FONT_DIR, "Inter_600SemiBold.ttf"), fontWeight: 600 },
    { src: path.join(FONT_DIR, "Inter_700Bold.ttf"), fontWeight: 700 },
  ],
});
Font.registerHyphenationCallback((w) => [w]);

export type PdfImage = { data: Buffer; format: "png" | "jpg" };

export interface PdfInput {
  tpl: TemplateConfig;
  number: string;
  version: number;
  inspectionDate: string;
  nextDueDate: string | null;
  data: Record<string, unknown>;
  items: Pick<ProtocolItem, "id" | "position" | "result" | "data" | "defects" | "note">[];
  snapshot: ProtocolSnapshot;
  customerAbsent: boolean;
  customerAbsentNote: string | null;
  logo?: PdfImage | null;
  signatures: { role: "technician" | "customer"; name: string | null; image: PdfImage | null; signedAt: string }[];
  photos: { itemId: string | null; caption: string | null; image: PdfImage }[];
  /** Kolik dalších fotek se do přílohy nevešlo. */
  morePhotos?: number;
  draft?: boolean;
}

const fmt = (d: string | null | undefined) =>
  d ? new Intl.DateTimeFormat("cs-CZ", { day: "numeric", month: "numeric", year: "numeric", timeZone: "Europe/Prague" }).format(new Date(d)) : "–";

export function ProtocolPdf(input: PdfInput) {
  const { tpl, snapshot: s } = input;
  const color = s.company.pdf_color || "#12305a";
  const st = styles(color);
  const eq = tpl.equipment;
  const tableFields = eq?.fields.filter((f) => f.inTable) ?? [];
  const counts = countResults(input.items);
  const defects: { n: string; where: string; d: Defect }[] = [];
  input.items.forEach((it, i) =>
    ((it.defects ?? []) as Defect[]).forEach((d) =>
      defects.push({ n: itemLabel(tpl, it.data, i), where: tpl.equipment?.texts.item.includes("{umisteni}") ? "" : String(it.data?.umisteni ?? ""), d }),
    ),
  );
  const resultLabel = (r: string | null) => eq?.results.find((x) => x.value === r)?.label ?? "–";
  const resultColor = (r: string | null) =>
    r === "ok" ? "#166534" : r === "defect" ? "#a16207" : r === "retired" ? "#b91c1c" : "#556070";
  const addr = (p?: { street?: string | null; city?: string | null; zip?: string | null } | null) =>
    p ? [p.street, [p.zip, p.city].filter(Boolean).join(" ")].filter(Boolean).join(", ") : "";
  
  return (
    <Document title={`${tpl.pdf.title} ${input.number}`} author={s.company.name} creator={APP.name} language="cs">
      <Page size="A4" style={st.page} wrap>
        <Text style={st.footerLeft} fixed>{`${s.company.pdf_footer ? `${s.company.pdf_footer} · ` : ""}Protokol vytvořen v ${APP.name}. Za obsah odpovídá technik.`}</Text>
        <Text style={st.footerRight} fixed render={({ pageNumber, totalPages }) => `${input.number} · strana ${pageNumber}/${totalPages}`} />
        {input.draft ? <Text style={st.watermark} fixed>NÁHLED – NEPODEPSÁNO</Text> : null}
        {/* Hlavička */}
        <View style={st.header}>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "center", flex: 1 }}>
            {input.logo ? <Image src={input.logo} style={st.logo} /> : null}
            <View>
              <Text style={st.company}>{s.company.name}</Text>
              <Text style={st.small}>{addr(s.company)}</Text>
              <Text style={st.small}>
                {[s.company.ico && `IČO ${s.company.ico}`, s.company.dic && `DIČ ${s.company.dic}`].filter(Boolean).join(" · ")}
              </Text>
              <Text style={st.small}>{[s.company.phone, s.company.email, s.company.web].filter(Boolean).join(" · ")}</Text>
            </View>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={st.small}>Číslo protokolu</Text>
            <Text style={st.number}>{input.number}{input.version > 1 ? ` (oprava v${input.version})` : ""}</Text>
            <Text style={st.small}>{tpl.dateLabel}: {fmt(input.inspectionDate)}</Text>
          </View>
        </View>

        <View style={st.titleBar}>
          <Text style={st.title}>{tpl.pdf.title}</Text>
        </View>
        {tpl.pdf.legalBasis && <Text style={[st.small, { marginBottom: 8 }]}>{tpl.pdf.legalBasis}</Text>}

        {/* Strany */}
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
          <View style={st.box}>
            <Text style={st.boxLabel}>{tpl.clientLabel}</Text>
            <Text style={st.bold}>{s.client?.name ?? "–"}</Text>
            <Text>{addr(s.client)}</Text>
            {s.client?.ico && <Text>IČO {s.client.ico}</Text>}
            {s.client?.contact_person && <Text>Kontakt: {s.client.contact_person}</Text>}
          </View>
          <View style={st.box}>
            <Text style={st.boxLabel}>Objekt</Text>
            <Text style={st.bold}>{s.site?.name ?? "–"}</Text>
            <Text>{addr(s.site)}</Text>
          </View>
          <View style={st.box}>
            <Text style={st.boxLabel}>{tpl.parties.technician}</Text>
            <Text style={st.bold}>{s.technician.name}</Text>
            <Text>{tpl.certificateLabel}:</Text>
            <Text style={st.bold}>{s.technician.certificate || "–"}</Text>
          </View>
        </View>

        {/* Tabulka zařízení */}
        {eq && (
          <>
            <Text style={st.h2}>{eq.texts.tableTitle}</Text>
            <View style={st.table}>
              <View style={[st.tr, st.th]}>
                <Text style={[st.td, { width: 22 }]}>Č.</Text>
                {tableFields
                  .filter((f) => f.key !== "inventarni_cislo")
                  .map((f) => (
                    <Text key={f.key} style={[st.td, { flex: f.key === "umisteni" ? 2.2 : 1 }]}>{f.label}</Text>
                  ))}
                <Text style={[st.td, { width: 58 }]}>Výsledek</Text>
              </View>
              {input.items.map((it, i) => (
                <View key={it.id} style={[st.tr, i % 2 ? { backgroundColor: "#f6f8fb" } : {}]} wrap={false}>
                  <Text style={[st.td, { width: 22 }]}>{String(it.data?.inventarni_cislo || i + 1)}</Text>
                  {tableFields
                    .filter((f) => f.key !== "inventarni_cislo")
                    .map((f) => (
                      <Text key={f.key} style={[st.td, { flex: f.key === "umisteni" ? 2.2 : 1 }]}>
                        {isEmpty(it.data?.[f.key]) ? "" : f.type === "select" ? f.options?.find((o) => o.value === it.data?.[f.key])?.label ?? String(it.data?.[f.key]) : `${String(it.data?.[f.key])}${f.unit ? ` ${f.unit}` : ""}`}
                      </Text>
                    ))}
                  <Text style={[st.td, { width: 58, color: resultColor(it.result), fontWeight: 700 }]}>{resultLabel(it.result)}</Text>
                </View>
              ))}
            </View>
            <Text style={[st.small, { marginTop: 4 }]}>
              Celkem {counts.total} · {resultsSummary(tpl, input.items)}
            </Text>
          </>
        )}

        {/* Závady */}
        {defects.length > 0 && (
          <View>
            <Text style={st.h2}>Zjištěné závady a opatření</Text>
            {defects.map(({ n, where, d }, i) => (
              <View key={i} style={st.defect} wrap={false}>
                <Text style={st.bold}>
                  {n}{where ? ` (${where})` : ""}: {d.label}
                </Text>
                {d.description ? <Text>{d.description}</Text> : null}
                {d.measure ? <Text>Opatření: {d.measure}{d.deadline ? ` – termín ${fmt(d.deadline)}` : ""}</Text> : null}
              </View>
            ))}
          </View>
        )}

        {/* Pole šablony po sekcích (údaje, měřidla, závěr…) */}
        {tpl.sections.map((sec) => {
          const filled = sec.fields.filter((f) => !isEmpty(input.data?.[f.key]));
          if (!filled.length) return null;
          const short = filled.filter((f) => f.type !== "textarea");
          const long = filled.filter((f) => f.type === "textarea");
          return (
            <View key={sec.key}>
              {tpl.sections.length > 1 && <Text style={st.h2}>{sec.title}</Text>}
              {short.length > 0 && (
                <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>
                  {short.map((f) => (
                    <View key={f.key} style={{ width: "50%", flexDirection: "row", paddingVertical: 2, paddingRight: 8 }} wrap={false}>
                      <Text style={{ width: "48%", color: "#5b6778" }}>{f.label}</Text>
                      <Text style={[st.bold, { width: "52%" }]}>{fieldValue(f, input.data?.[f.key])}</Text>
                    </View>
                  ))}
                </View>
              )}
              {long.map((f) => (
                <View key={f.key} style={{ marginTop: 8 }} wrap={false}>
                  <Text style={st.h3}>{f.label}</Text>
                  <Text>{fieldValue(f, input.data?.[f.key])}</Text>
                </View>
              ))}
            </View>
          );
        })}

        {tpl.nextDue.months !== null && input.nextDueDate && (
          <View style={st.due} wrap={false}>
            <Text style={st.bold}>Termín příští kontroly: {fmt(input.nextDueDate)}</Text>
          </View>
        )}

        {/* Podpisy */}
        <View wrap={false} style={{ marginTop: 14 }}>
          {tpl.pdf.declaration && <Text style={[st.small, { marginBottom: 6 }]}>{tpl.pdf.declaration}</Text>}
          <View style={{ flexDirection: "row", gap: 16 }}>
            {(["technician", "customer"] as const).map((role) => {
              const sig = input.signatures.find((x) => x.role === role);
              return (
                <View key={role} style={st.sigBox}>
                  <View style={st.sigArea}>
                    {sig?.image ? <Image src={sig.image} style={st.sigImg} /> : null}
                    {role === "customer" && input.customerAbsent ? (
                      <Text style={st.small}>{tpl.parties.customer} nebyl(a) přítomen(a).{input.customerAbsentNote ? ` ${input.customerAbsentNote}` : ""}</Text>
                    ) : null}
                  </View>
                  <Text style={st.bold}>
                    {role === "technician" ? s.technician.name : sig?.name || (input.customerAbsent ? "–" : "")}
                  </Text>
                  <Text style={st.small}>
                    {role === "technician" ? tpl.parties.technician : tpl.parties.customer}
                    {sig ? ` · ${fmt(sig.signedAt)}` : ""}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Příloha: fotky */}
        {input.photos.length > 0 && (
          <View break>
            <Text style={st.h2}>Příloha – fotodokumentace</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {input.photos.map((ph, i) => {
                const idx = input.items.findIndex((x) => x.id === ph.itemId);
                const it = idx >= 0 ? input.items[idx] : null;
                const label = it
                  ? `${itemLabel(tpl, it.data, idx)}${it.data?.umisteni && !tpl.equipment?.texts.item.includes("{umisteni}") ? `, ${it.data.umisteni}` : ""}`
                  : "";
                return (
                  <View key={i} style={{ width: "31.5%" }} wrap={false}>
                    <Image src={ph.image} style={{ width: "100%", height: 120, objectFit: "cover", borderRadius: 3 }} />
                    <Text style={st.small}>Foto {i + 1}{label ? `: ${label}` : ""}{ph.caption ? ` – ${ph.caption}` : ""}</Text>
                  </View>
                );
              })}
            </View>
            {!!input.morePhotos && <Text style={st.small}>Dalších fotografií uložených v archivu dodavatele: {input.morePhotos}.</Text>}
          </View>
        )}

      </Page>
    </Document>
  );
}

const isEmpty = (v: unknown) => v === null || v === undefined || v === "" || v === false;

function fieldValue(f: FieldDef, v: unknown) {
  const val =
    f.type === "select"
      ? f.options?.find((o) => o.value === v)?.label ?? String(v)
      : f.type === "date"
        ? fmt(String(v))
        : f.type === "checkbox"
          ? v ? "Ano" : "Ne"
          : String(v);
  return `${val}${f.unit ? ` ${f.unit}` : ""}`;
}

function styles(color: string) {
  return StyleSheet.create({
    page: { fontFamily: "Inter", fontSize: 8.5, color: "#0f172a", paddingTop: 28, paddingBottom: 44, paddingHorizontal: 32 },
    watermark: { position: "absolute", top: 380, left: 60, fontSize: 48, color: "#f1d7c6", transform: "rotate(-30deg)", fontWeight: 700 },
    header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
    logo: { width: 64, height: 40, objectFit: "contain" },
    company: { fontSize: 11, fontWeight: 700, color },
    number: { fontSize: 12, fontWeight: 700, color },
    small: { fontSize: 7.5, color: "#556070" },
    titleBar: { backgroundColor: color, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 3, marginBottom: 4 },
    title: { color: "#fff", fontSize: 12.5, fontWeight: 700 },
    box: { flex: 1, borderWidth: 0.7, borderColor: "#dde3ea", borderRadius: 3, padding: 7, gap: 1 },
    boxLabel: { fontSize: 7, color: "#556070", textTransform: "uppercase", marginBottom: 2, fontWeight: 600 },
    bold: { fontWeight: 700 },
    h2: { fontSize: 10, fontWeight: 700, color, marginTop: 10, marginBottom: 5 },
    h3: { fontSize: 8.5, fontWeight: 700, color },
    table: { borderWidth: 0.7, borderColor: "#dde3ea", borderRadius: 2 },
    tr: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: "#e5e9ef" },
    th: { backgroundColor: "#eef4fb", fontWeight: 700 },
    td: { paddingVertical: 3, paddingHorizontal: 4, fontSize: 7.5 },
    defect: { borderLeftWidth: 2, borderColor: "#e0570b", paddingLeft: 6, marginBottom: 5 },
    due: { marginTop: 10, padding: 7, backgroundColor: "#fff4ed", borderRadius: 3 },
    sigBox: { flex: 1, borderTopWidth: 0, gap: 1 },
    sigArea: { height: 62, borderBottomWidth: 0.7, borderColor: "#94a3b8", justifyContent: "flex-end", marginBottom: 3 },
    sigImg: { height: 56, objectFit: "contain", objectPosition: "left" },
    footerLeft: { position: "absolute", bottom: 16, left: 32, fontSize: 7, color: "#556070" },
    footerRight: { position: "absolute", bottom: 16, right: 32, fontSize: 7, color: "#556070" },
  });
}
