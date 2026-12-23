"use client";

/** Shown when a page crashes. Issues are saved after every change, so a crash does not lose them. */
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid h-dvh place-content-center justify-items-center gap-3 px-4 text-center">
      <h1 className="text-base font-semibold">Something went wrong</h1>
      <p className="max-w-80 text-muted">Your saved issues are still in this browser.</p>
      <div className="flex gap-2">
        <button type="button" onClick={reset} className="h-touch rounded-md bg-accent px-4 font-medium text-on-accent hover:opacity-90 md:h-8">
          Try again
        </button>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="h-touch rounded-md border border-line px-4 hover:bg-hover md:h-8"
        >
          Reload the page
        </button>
      </div>
    </main>
  );
}
