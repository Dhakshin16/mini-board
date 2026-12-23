import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/Skeleton";
import { SidebarNav } from "@/components/SidebarNav";
import { Workspace } from "@/components/Workspace";
import { isView, TEAM, VIEWS } from "@/lib/issues";

/** Built ahead of time, so the browser can fetch both views early and switch between them offline. */
export const generateStaticParams = () => VIEWS.map((view) => ({ key: TEAM.key, view }));

interface Props {
  params: Promise<{ key: string; view: string }>;
}

/** Screen readers announce the title after a view change, so each view has its own. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { view } = await params;
  return isView(view) ? { title: view === "list" ? "Issue list" : "Issue board" } : {};
}

export default async function TeamPage({ params }: Props) {
  const { key, view } = await params;
  if (key !== TEAM.key || !isView(view)) notFound();

  return (
    <div className="grid h-dvh grid-cols-[minmax(0,1fr)] md:grid-cols-[var(--spacing-sidebar)_minmax(0,1fr)]">
      <aside className="hidden md:block">
        <SidebarNav />
      </aside>
      <main className="flex min-h-0 min-w-0 flex-col bg-panel md:my-2 md:mr-2 md:rounded-lg md:border md:border-line">
        {/* The filter is in the URL, which is only known in the browser. */}
        <Suspense fallback={<Skeleton view={view} />}>
          <Workspace view={view} />
        </Suspense>
      </main>
    </div>
  );
}
