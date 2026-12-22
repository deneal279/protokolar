import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { InstallGuide } from "@/components/pwa/install-guide";

export const metadata: Metadata = { title: "Aplikace v telefonu" };

export default function TelefonPage() {
  return (
    <>
      <PageHeader title="Aplikace v telefonu" subtitle="Ikona na ploše, celá obrazovka, bez App Storu a Google Play" />
      <div className="max-w-xl">
        <InstallGuide />
      </div>
    </>
  );
}
