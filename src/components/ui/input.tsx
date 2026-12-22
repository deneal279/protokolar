import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "flex h-12 w-full rounded-xl border border-[#8a94a3] bg-white px-4 text-base text-foreground placeholder:text-muted-foreground/70 focus:border-primary-600 focus:ring-2 focus:ring-primary-600/25 focus:outline-none disabled:opacity-60 aria-invalid:border-danger-600",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "flex min-h-28 w-full rounded-xl border border-[#8a94a3] bg-white px-4 py-3 text-base focus:border-primary-600 focus:ring-2 focus:ring-primary-600/25 focus:outline-none",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-sm font-semibold text-foreground", className)} {...props} />;
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "flex h-12 w-full rounded-xl border border-[#8a94a3] bg-white px-3 text-base text-foreground focus:border-primary-600 focus:ring-2 focus:ring-primary-600/25 focus:outline-none disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}
