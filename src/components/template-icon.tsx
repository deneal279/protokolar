import { Factory, FireExtinguisher, Flame, KeyRound, SearchCheck, type LucideProps } from "lucide-react";
import type { TemplateMeta } from "@/templates/registry";

const ICONS = { FireExtinguisher, Flame, Factory, KeyRound, SearchCheck };

export function TemplateIcon({ name, ...props }: { name: TemplateMeta["icon"] } & LucideProps) {
  const Icon = ICONS[name];
  return <Icon {...props} />;
}
