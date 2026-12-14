import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/components/auth/forms";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";

export const metadata: Metadata = { title: "Registrace" };

export default function RegistracePage() {
  return (
    <AuthShell title="Vyzkoušejte 14 dní zdarma" subtitle="Až 10 protokolů, všechny funkce. Bez karty.">
      <GoogleButton label="Registrovat přes Google" />
      <OrDivider />
      <SignUpForm />
      <p className="mt-6 text-center text-sm">
        Už máte účet?{" "}
        <Link href="/prihlaseni" className="font-semibold text-primary-600 underline">
          Přihlaste se
        </Link>
      </p>
    </AuthShell>
  );
}
