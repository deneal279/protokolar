"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { reportClientErrorAction } from "@/lib/actions/report";

/** „Něco se pokazilo“ – společné pro web i aplikaci. */
export function ErrorView({ error, retry, home }: { error: Error & { digest?: string }; retry: () => void; home: { href: string; label: string } }) {
  const path = usePathname();
  useEffect(() => {
    // Chyby ze serveru (mají digest) už zapsal server
    if (!error.digest) reportClientErrorAction(error.message, path).catch(() => {});
  }, [error, path]);
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-3xl font-extrabold text-primary-900">Něco se pokazilo</h1>
      <p className="mt-3 text-muted-foreground">
        Zkuste to prosím znovu. Rozepsaný protokol zůstává uložený. Pokud se chyba opakuje, zkontrolujte připojení k internetu.
      </p>
      <div className="mt-6 grid gap-2">
        <Button onClick={retry}><RotateCcw /> Zkusit znovu</Button>
        <Link href={home.href} className={buttonVariants({ variant: "outline" })}>{home.label}</Link>
      </div>
    </div>
  );
}
