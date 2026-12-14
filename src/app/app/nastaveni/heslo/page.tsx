import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { NewPasswordForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Změna hesla" };

export default function HesloPage() {
  return (
    <>
      <PageHeader title="Změna hesla" />
      <Card className="max-w-md">
        <NewPasswordForm />
      </Card>
    </>
  );
}
