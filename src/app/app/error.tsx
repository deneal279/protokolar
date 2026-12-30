"use client";
import { ErrorView } from "@/components/error-view";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView error={error} retry={reset} home={{ href: "/app", label: "Zpět na přehled" }} />;
}
