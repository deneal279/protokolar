import { NotFoundView } from "@/components/not-found-view";

export default function NotFound() {
  return <NotFoundView text="Záznam neexistuje, byl smazaný, nebo patří jiné firmě." href="/app" label="Zpět na přehled" />;
}
