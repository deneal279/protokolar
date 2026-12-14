import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { saveJobAction } from "@/lib/actions/jobs";
import { templateList } from "@/templates/registry";

export type SiteOption = { id: string; name: string; city: string | null; clients: { name: string; email: string | null } | null };
export type MemberOption = { id: string; name: string };

export function JobForm({
  sites,
  members,
  values,
}: {
  sites: SiteOption[];
  members: MemberOption[];
  values: { id?: string; site_id?: string; template?: string; date: string; time: string; duration: number; assigned_to?: string | null; note?: string | null; notified?: boolean };
}) {
  const site = sites.find((s) => s.id === values.site_id);
  return (
    <form action={saveJobAction} className="space-y-4">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <Field label="Zákazník a objekt" htmlFor="site_id">
        <Select id="site_id" name="site_id" required defaultValue={values.site_id ?? ""}>
          <option value="" disabled>Vyberte…</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.clients?.name} – {s.name}{s.city ? `, ${s.city}` : ""}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Obor" htmlFor="template">
        <Select id="template" name="template" required defaultValue={values.template ?? ""}>
          <option value="" disabled>Vyberte…</option>
          {templateList().map((t) => (
            <option key={t.slug} value={t.slug}>{t.name}</option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="Datum" htmlFor="date">
          <Input id="date" name="date" type="date" required defaultValue={values.date} />
        </Field>
        <Field label="Čas" htmlFor="time">
          <Input id="time" name="time" type="time" required step={900} defaultValue={values.time} />
        </Field>
        <Field label="Délka" htmlFor="duration">
          <Select id="duration" name="duration" defaultValue={String(values.duration)}>
            {[30, 60, 90, 120, 180, 240, 480].map((m) => (
              <option key={m} value={m}>{m < 60 ? `${m} min` : `${m / 60} h`.replace(".5", ",5")}</option>
            ))}
          </Select>
        </Field>
      </div>
      {members.length > 1 && (
        <Field label="Technik" htmlFor="assigned_to">
          <Select id="assigned_to" name="assigned_to" defaultValue={values.assigned_to ?? ""}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </Select>
        </Field>
      )}
      <Field label="Poznámka" htmlFor="note" hint="Např. klíče u správce, vjezd ze dvora. Pokud pošlete e-mail, uvidí ji i zákazník.">
        <Textarea id="note" name="note" rows={3} maxLength={1000} defaultValue={values.note ?? ""} />
      </Field>
      <label className="flex items-start gap-3 rounded-xl bg-muted p-4">
        <input type="checkbox" name="notify" className="mt-1 size-5 accent-accent-600" defaultChecked={!values.id} />
        <span>
          <span className="font-semibold">Poslat zákazníkovi e-mail s termínem</span>
          <span className="block text-sm text-muted-foreground">
            {site
              ? site.clients?.email
                ? `Na ${site.clients.email}, s pozvánkou do kalendáře.`
                : "Zákazník nemá vyplněný e-mail – e-mail se nepošle."
              : "Pokud má zákazník vyplněný e-mail. Přijde i pozvánka do kalendáře."}
            {values.notified && " Termín už jednou odešel – zaškrtněte jen při změně."}
          </span>
        </span>
      </label>
      <Button size="lg" className="w-full sm:w-auto">{values.id ? "Uložit změny" : "Naplánovat"}</Button>
    </form>
  );
}
