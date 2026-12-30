"use client";

import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PhotoView {
  id: string;
  item_id: string | null;
  path: string;
  url: string;
  kind: string;
  caption: string | null;
}

/** Tlačítko pro focení / výběr fotek (více najednou). */
export function PhotoButton({
  onFiles,
  label = "Vyfotit",
  busy,
  variant = "outline",
  camera = true,
  className,
}: {
  onFiles: (files: File[]) => void;
  label?: string;
  busy?: boolean;
  variant?: "outline" | "primary" | "accent";
  camera?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const styles = {
    outline: "border-2 border-primary-800 bg-white text-primary-800",
    primary: "bg-primary-800 text-white",
    accent: "bg-accent-600 text-white",
  };
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        capture={camera ? "environment" : undefined}
        multiple={!camera}
        className="sr-only"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => ref.current?.click()}
        className={cn("inline-flex h-12 items-center justify-center gap-2 rounded-xl px-4 font-semibold disabled:opacity-60", styles[variant], className)}
      >
        {busy ? <Loader2 className="size-5 animate-spin" /> : camera ? <Camera className="size-5" /> : <ImagePlus className="size-5" />}
        {label}
      </button>
    </>
  );
}

export function PhotoStrip({ photos, onDelete }: { photos: PhotoView[]; onDelete?: (id: string) => void }) {
  const [open, setOpen] = useState<PhotoView | null>(null);
  if (!photos.length) return null;
  return (
    <>
      <ul className="flex gap-3 overflow-x-auto pt-2 pr-2 pb-1">
        {photos.map((p, i) => (
          <li key={p.id} className="relative shrink-0">
            <button type="button" onClick={() => setOpen(p)} className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`Foto ${i + 1}`} className="size-20 rounded-lg border object-cover" />
            </button>
            {onDelete && (
              <button
                type="button"
                aria-label="Smazat fotku"
                onClick={() => onDelete(p.id)}
                className="absolute -top-1.5 -right-1.5 grid size-7 place-items-center rounded-full bg-white shadow ring-1 ring-border"
              >
                <X className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {open && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-4" onClick={() => setOpen(null)} role="dialog">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={open.url} alt="" className="max-h-full max-w-full rounded-lg" />
        </div>
      )}
    </>
  );
}
