"use client";

import { useMemo, useState } from "react";
import { Input, Select } from "@/components/ui/input";
import type { SiteOption } from "./job-form";

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Výběr objektu s hledáním (u delšího seznamu zákazníků). */
export function SitePicker({ sites, defaultValue }: { sites: SiteOption[]; defaultValue?: string }) {
  const [q, setQ] = useState("");
  const [value, setValue] = useState(defaultValue ?? "");
  const label = (s: SiteOption) => `${s.clients?.name ?? ""} – ${s.name}${s.city ? `, ${s.city}` : ""}`;
  const shown = useMemo(() => {
    const t = norm(q.trim());
    return t ? sites.filter((s) => s.id === value || norm(label(s)).includes(t)) : sites;
  }, [q, sites, value]);

  return (
    <div className="space-y-2">
      {sites.length > 8 && (
        <Input type="search" placeholder="Hledat zákazníka, objekt nebo obec…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Hledat objekt" />
      )}
      <Select id="site_id" name="site_id" required value={value} onChange={(e) => setValue(e.target.value)}>
        <option value="" disabled>{q && shown.length === 0 ? "Nic nenalezeno" : `Vyberte… (${shown.length})`}</option>
        {shown.map((s) => (
          <option key={s.id} value={s.id}>{label(s)}</option>
        ))}
      </Select>
    </div>
  );
}
