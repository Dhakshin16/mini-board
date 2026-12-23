"use client";

import { Columns3, List } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TEAM, viewHref } from "@/lib/issues";

const LINKS = [
  { href: viewHref("list"), label: "All issues", Icon: List },
  { href: viewHref("board"), label: "Board", Icon: Columns3 },
];

/** Shared by the desktop sidebar and the mobile drawer. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col p-3">
      <p className="flex h-9 items-center px-2 text-base font-semibold">Mini Board</p>
      <nav aria-label="Workspace" className="mt-4">
        <p className="px-2 pb-1 text-xs text-muted">{TEAM.name}</p>
        <ul className="space-y-0.5">
          {LINKS.map(({ href, label, Icon }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={pathname === href ? "page" : undefined}
                className="flex h-touch items-center gap-2 rounded-md px-2 text-muted hover:bg-hover hover:text-text aria-[current=page]:bg-hover aria-[current=page]:font-medium aria-[current=page]:text-text md:h-8"
              >
                <Icon aria-hidden size={16} />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="mt-auto px-2 text-xs text-muted">Clone Hackathon practice build. Not affiliated with Linear.</p>
    </div>
  );
}
