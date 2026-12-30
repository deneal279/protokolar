import Link from "next/link";
import type { Metadata } from "next";
import { Mail, UserMinus } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { seatLimit } from "@/lib/team";
import { cancelInviteAction, changeRoleAction, inviteAction, removeMemberAction } from "@/lib/actions/team";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Uživatelé a role" };

const MSG: Record<string, [tone: "ok" | "warn" | "danger", text: string]> = {
  role: ["danger", "Uživatele může spravovat jen majitel účtu."],
  email: ["danger", "Zkontrolujte prosím e-mailovou adresu."],
  clen: ["warn", "Tento uživatel už ve firmě je."],
  mista: ["warn", "Všechna místa v tarifu jsou obsazená. Přidejte místa v Předplatném (tarif Tým)."],
  ulozeni: ["danger", "Pozvánku se nepodařilo uložit. Zkuste to prosím znovu."],
  majitel: ["danger", "Firma musí mít alespoň jednoho majitele."],
  sebe: ["warn", "Sami sebe odebrat nemůžete. Požádejte jiného majitele."],
};

type Member = { user_id: string; role: "owner" | "technician"; created_at: string; profiles: { full_name: string | null; email: string | null } | null };

export default async function UzivatelePage({ searchParams }: PageProps<"/app/nastaveni/uzivatele">) {
  const sp = await searchParams;
  const { supabase, org, user, role } = await getAppContext();
  const isOwner = role === "owner";
  const [{ data: m }, { data: inv }] = await Promise.all([
    supabase.from("memberships").select("user_id, role, created_at, profiles(full_name, email)").eq("org_id", org.id).order("created_at"),
    supabase.from("invitations").select("id, email, role, expires_at").eq("org_id", org.id).is("accepted_at", null).order("created_at"),
  ]);
  const members = (m ?? []) as unknown as Member[];
  const invites = (inv ?? []).filter((i) => new Date(i.expires_at) > new Date());
  const limit = seatLimit(org);
  const used = members.length + invites.length;
  const msg = typeof sp.chyba === "string" ? MSG[sp.chyba] : null;

  return (
    <>
      <PageHeader title="Uživatelé a role" subtitle={`Obsazeno ${used} z ${limit} míst v tarifu`} />
      {msg && <Alert tone={msg[0]} className="mb-4">{msg[1]}</Alert>}
      {typeof sp.pozvano === "string" && (
        <Alert tone={sp.email ? "warn" : "ok"} className="mb-4">
          {sp.email === "vypnuto"
            ? `Pozvánka pro ${sp.pozvano} je uložená, ale e-maily zatím nejsou zapnuté. Pošlete kolegovi odkaz níže ručně.`
            : sp.email === "chyba"
              ? `Pozvánka pro ${sp.pozvano} je uložená, e-mail se ale nepodařilo odeslat. Pošlete odkaz ručně.`
              : `Pozvánka odešla na ${sp.pozvano}.`}
        </Alert>
      )}
      {(sp.ulozeno || sp.odebrano || sp.zruseno) && <Alert tone="ok" className="mb-4">Hotovo.</Alert>}

      <Card className="mb-6">
        <CardTitle className="mb-3">Členové firmy</CardTitle>
        <ul className="divide-y">
          {members.map((x) => (
            <li key={x.user_id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-52">
                <p className="font-semibold">{x.profiles?.full_name || x.profiles?.email}{x.user_id === user.id && " (vy)"}</p>
                <p className="text-sm text-muted-foreground">{x.profiles?.email}</p>
              </div>
              {isOwner ? (
                <>
                  <form action={changeRoleAction} className="flex items-center gap-2">
                    <input type="hidden" name="user_id" value={x.user_id} />
                    <Select name="role" defaultValue={x.role} className="h-10 w-36 text-sm" aria-label="Role">
                      <option value="owner">Majitel</option>
                      <option value="technician">Technik</option>
                    </Select>
                    <Button size="sm" variant="ghost">Uložit</Button>
                  </form>
                  {x.user_id !== user.id && (
                    <form action={removeMemberAction}>
                      <input type="hidden" name="user_id" value={x.user_id} />
                      <Button size="sm" variant="ghost" className="text-danger-700" aria-label={`Odebrat ${x.profiles?.email ?? ""}`}>
                        <UserMinus /> Odebrat
                      </Button>
                    </form>
                  )}
                </>
              ) : (
                <span className="text-sm">{x.role === "owner" ? "Majitel" : "Technik"}</span>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          <b>Majitel</b> spravuje firmu, předplatné a uživatele. <b>Technik</b> dělá protokoly a vidí společný archiv, klienty a zakázky.
        </p>
      </Card>

      {invites.length > 0 && (
        <Card className="mb-6">
          <CardTitle className="mb-3">Čekající pozvánky</CardTitle>
          <ul className="divide-y">
            {invites.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{i.email}</p>
                  <p className="text-sm text-muted-foreground">
                    {i.role === "owner" ? "Majitel" : "Technik"} · platí do {formatDate(i.expires_at)}
                  </p>
                  {isOwner && <p className="mt-1 break-all text-xs text-muted-foreground">Odkaz: {`/pozvanka/${i.id}`}</p>}
                </div>
                {isOwner && (
                  <form action={cancelInviteAction}>
                    <input type="hidden" name="id" value={i.id} />
                    <Button size="sm" variant="ghost">Zrušit</Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {isOwner && (
        <Card>
          <CardTitle className="mb-3">Pozvat kolegu</CardTitle>
          {used >= limit ? (
            <Alert tone="warn">
              Všechna místa jsou obsazená.{" "}
              <Link href="/app/nastaveni/predplatne" className="font-bold underline">
                {org.plan === "team" ? "Přidat místa" : "Přejít na tarif Tým"}
              </Link>
            </Alert>
          ) : (
            <form action={inviteAction} className="flex flex-col gap-3 sm:flex-row">
              <Input name="email" type="email" required placeholder="kolega@firma.cz" aria-label="E-mail kolegy" className="sm:flex-1" />
              <Select name="role" defaultValue="technician" className="sm:w-40" aria-label="Role">
                <option value="technician">Technik</option>
                <option value="owner">Majitel</option>
              </Select>
              <Button><Mail /> Pozvat</Button>
            </form>
          )}
        </Card>
      )}
    </>
  );
}
