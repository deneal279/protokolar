import Link from "next/link";
import type { Metadata } from "next";
import { Users } from "lucide-react";
import { buttonVariants, Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/card";
import { loadInvitation } from "@/lib/invitations";
import { createClient } from "@/lib/supabase/server";
import { acceptInviteAction } from "@/lib/actions/team";
import { APP } from "@/config/app";

export const metadata: Metadata = { title: "Pozvánka do týmu", robots: { index: false } };

export default async function PozvankaPage({ params, searchParams }: PageProps<"/pozvanka/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const inv = await loadInvitation(id);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <section className="mx-auto max-w-lg px-4 py-16 text-center">
      <Users className="mx-auto size-12 text-primary-600" aria-hidden />
      {!inv || inv.expired ? (
        <>
          <h1 className="mt-4 text-2xl font-extrabold text-primary-900">Pozvánka neplatí</h1>
          <p className="mt-2 text-muted-foreground">Odkaz je neplatný nebo vypršel. Požádejte prosím o novou pozvánku.</p>
        </>
      ) : inv.accepted ? (
        <>
          <h1 className="mt-4 text-2xl font-extrabold text-primary-900">Pozvánka už je přijatá</h1>
          <Link href="/app" className={buttonVariants({ size: "lg", className: "mt-6" })}>Otevřít aplikaci</Link>
        </>
      ) : (
        <>
          <h1 className="mt-4 text-2xl font-extrabold text-primary-900">Pozvánka do firmy {inv.orgName}</h1>
          <p className="mt-2 text-muted-foreground">
            Jako {inv.role === "owner" ? "majitel" : "technik"} v aplikaci {APP.name}. Pozvánka je pro <b>{inv.email}</b>.
          </p>
          {sp.chyba === "email" && (
            <Alert tone="danger" className="mt-4 text-left">
              Jste přihlášeni jiným e-mailem ({user?.email}). Odhlaste se a přihlaste se jako {inv.email}.
            </Alert>
          )}
          {user ? (
            <form action={acceptInviteAction} className="mt-6">
              <input type="hidden" name="id" value={inv.id} />
              <Button size="lg">Přijmout pozvánku</Button>
            </form>
          ) : (
            <div className="mt-6 flex flex-col items-center gap-3">
              <Link href={`/registrace?pozvanka=${inv.id}`} className={buttonVariants({ size: "lg" })}>Nemám účet – registrovat</Link>
              <Link href={`/prihlaseni?next=/pozvanka/${inv.id}`} className={buttonVariants({ variant: "outline" })}>Už mám účet – přihlásit</Link>
            </div>
          )}
        </>
      )}
    </section>
  );
}
