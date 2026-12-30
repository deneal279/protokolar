import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/forms";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { Alert } from "@/components/ui/card";

export const metadata: Metadata = { title: "Přihlášení" };

const errors: Record<string, string> = {
  odkaz: "Odkaz je neplatný nebo už vypršel. Přihlaste se prosím znovu.",
  google: "Přihlášení přes Google se nepovedlo. Zkuste to znovu nebo použijte e-mail.",
};

export default async function PrihlaseniPage({ searchParams }: PageProps<"/prihlaseni">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const chyba = typeof sp.chyba === "string" ? errors[sp.chyba] : undefined;
  return (
    <AuthShell title="Přihlášení">
      {chyba && <Alert tone="danger" className="mb-4">{chyba}</Alert>}
      {sp.ucet === "smazan" && <Alert tone="ok" className="mb-4">Účet je smazaný. Děkujeme, že jste aplikaci vyzkoušeli.</Alert>}
      <GoogleButton next={next} />
      <OrDivider />
      <SignInForm next={next} />
      <p className="mt-6 text-center text-sm">
        Ještě nemáte účet?{" "}
        <Link href="/registrace" className="font-semibold text-primary-600 underline">
          Vyzkoušejte 14 dní zdarma
        </Link>
      </p>
    </AuthShell>
  );
}
