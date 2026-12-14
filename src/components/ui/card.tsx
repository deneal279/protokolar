import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl border bg-white p-5 shadow-sm", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("text-lg font-bold text-primary-900", className)} {...props} />;
}

export function Alert({
  tone = "info",
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { tone?: "info" | "ok" | "warn" | "danger" }) {
  const tones = {
    info: "bg-primary-50 border-primary-200 text-primary-900",
    ok: "bg-ok-50 border-ok-600/30 text-ok-700",
    warn: "bg-warn-50 border-warn-300 text-warn-700",
    danger: "bg-danger-50 border-danger-600/30 text-danger-700",
  };
  return <div role="status" className={cn("rounded-xl border px-4 py-3 text-sm", tones[tone], className)} {...props} />;
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed bg-muted/50 px-6 py-12 text-center">
      <div className="mb-3 text-primary-600 [&_svg]:size-10">{icon}</div>
      <p className="text-lg font-bold text-primary-900">{title}</p>
      <p className="mt-1 max-w-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
