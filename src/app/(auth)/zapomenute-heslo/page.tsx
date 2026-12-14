import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetRequestForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Zapomenuté heslo" };

export default function ZapomenuteHesloPage() {
  return (
    <AuthShell title="Zapomenuté heslo" subtitle="Pošleme vám odkaz pro nastavení nového hesla.">
      <ResetRequestForm />
      <p className="mt-6 text-center text-sm">
        <Link href="/prihlaseni" className="font-semibold text-primary-600 underline">
          Zpět na přihlášení
        </Link>
      </p>
    </AuthShell>
  );
}
