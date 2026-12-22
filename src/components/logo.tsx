import Link from "next/link";
import { APP } from "@/config/app";
import { MARK, markSvg } from "@/config/mark";
import { cn } from "@/lib/utils";

const ON_DARK = { ground: "#ffffff", sheet: MARK.ground, line: "#5d7fae", check: MARK.check };

export function Logo({ href = "/", light = false, className }: { href?: string; light?: boolean; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 font-bold tracking-tight", className)}>
      <span className="size-9 shrink-0 [&_svg]:size-full" aria-hidden dangerouslySetInnerHTML={{ __html: markSvg(light ? ON_DARK : MARK) }} />
      <span className={cn("text-lg", light ? "text-white" : "text-primary-900")}>{APP.name}</span>
    </Link>
  );
}
