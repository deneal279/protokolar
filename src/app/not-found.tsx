import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { NotFoundView } from "@/components/not-found-view";

export const metadata: Metadata = { title: "Stránka nenalezena" };

export default function NotFound() {
  return (
    <main className="flex-1">
      <div className="bg-primary-900 px-4 py-5"><Logo light /></div>
      <NotFoundView text="Odkaz je neplatný nebo stránka už neexistuje." href="/" label="Na úvodní stránku" />
    </main>
  );
}
