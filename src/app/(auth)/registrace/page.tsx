import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/components/auth/forms";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { loadInvitation } from "@/lib/invitations";

export const metadata: Metadata = { title: "Registrace" };

export default async function RegistracePage({ searchParams }: PageProps<"/registrace">) {
  const sp = await searchParams;
  // Registrace z pozvánky: e-mail a název firmy bereme z pozvánky, ne z adresy (nedá se podvrhnout).
  const invite = typeof sp.pozvanka === "string" ? await loadInvitation(sp.pozvanka) : null;
  const email = invite?.email;
  const firma = invite?.orgName;
  return (
    <AuthShell title={firma ? "Pozvánka do týmu" : "Vyzkoušejte 14 dní zdarma"} subtitle={firma ? "Založte si účet a můžete začít." : "Až 10 protokolů, všechny funkce. Bez karty."}>
      <GoogleButton label="Registrovat přes Google" />
      <OrDivider />
      <SignUpForm email={email} invited={firma} />
      <p className="mt-6 text-center text-sm">
        Už máte účet?{" "}
        <Link href="/prihlaseni" className="font-semibold text-primary-600 underline">
          Přihlaste se
        </Link>
      </p>
    </AuthShell>
  );
}
