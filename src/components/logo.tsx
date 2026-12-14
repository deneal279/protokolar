import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { APP } from "@/config/app";
import { cn } from "@/lib/utils";

export function Logo({ href = "/", light = false, className }: { href?: string; light?: boolean; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 font-extrabold tracking-tight", className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-accent-600 text-white">
        <ClipboardCheck className="size-5" />
      </span>
      <span className={cn("text-lg", light ? "text-white" : "text-primary-900")}>{APP.name}</span>
    </Link>
  );
}
