import { getAppContext } from "@/lib/session";
import { MobileBottomBar, MobileTopBar, Sidebar } from "@/components/app/nav";
import { PlanBanner } from "@/components/app/plan-banner";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const { profile, org, access, user } = await getAppContext();
  const name = profile.full_name || user.email || "?";
  const initials = name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]!.toUpperCase())
    .join("");

  return (
    <div className="flex min-h-screen bg-muted">
      <Sidebar orgName={org.name} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar initials={initials} />
        <PlanBanner access={access} />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pb-10">{children}</main>
      </div>
      <MobileBottomBar />
    </div>
  );
}
