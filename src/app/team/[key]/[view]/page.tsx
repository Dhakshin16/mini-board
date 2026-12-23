import { notFound } from "next/navigation";
import { SidebarNav } from "@/components/SidebarNav";
import { Workspace } from "@/components/Workspace";
import { isView, TEAM } from "@/lib/issues";

export default async function TeamPage({ params }: { params: Promise<{ key: string; view: string }> }) {
  const { key, view } = await params;
  if (key !== TEAM.key || !isView(view)) notFound();

  return (
    <div className="grid h-dvh grid-cols-[minmax(0,1fr)] md:grid-cols-[var(--spacing-sidebar)_minmax(0,1fr)]">
      <aside className="hidden md:block">
        <SidebarNav />
      </aside>
      <main className="flex min-h-0 min-w-0 flex-col bg-panel md:my-2 md:mr-2 md:rounded-lg md:border md:border-line">
        <Workspace view={view} />
      </main>
    </div>
  );
}
