import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export function NotFoundView({ text, href, label }: { text: string; href: string; label: string }) {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-3xl font-extrabold text-primary-900">Stránka nenalezena</h1>
      <p className="mt-3 text-muted-foreground">{text}</p>
      <Link href={href} className={buttonVariants({ className: "mt-6 w-full" })}>{label}</Link>
    </div>
  );
}
