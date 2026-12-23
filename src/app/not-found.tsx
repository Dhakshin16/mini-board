import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="grid h-full place-content-center gap-3 px-4 text-center">
      <h1 className="text-base font-semibold">This page does not exist</h1>
      <Link href="/team/PRA/list" className="text-accent underline underline-offset-4">
        Go to all issues
      </Link>
    </main>
  );
}
