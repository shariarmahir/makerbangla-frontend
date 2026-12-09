"use client";

import { useEffect } from "react";
import { MagicButton, MagicLink } from "@/components/ui/magic-button";
import { site } from "@/lib/site";

/**
 * Shared fallback for the error boundaries. Shows no error details (server errors only carry a digest,
 * which is printed so a visitor can quote it); `retry` re-fetches and re-renders the failed segment.
 */
export function ErrorView({ error, retry, home = "/", homeLabel = "Go home" }: { error: unknown; retry: () => void; home?: string; homeLabel?: string }) {
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="container-x grid min-h-[60vh] place-content-center py-16 text-center" role="alert">
      <p className="text-6xl font-extrabold tracking-tight text-brand">Oops</p>
      <h1 className="mt-3 text-xl font-bold">Something went wrong on our side</h1>
      <p className="mx-auto mt-2 max-w-md text-[13px] text-subtle">
        Please try again in a moment. If it keeps happening, call or WhatsApp us at {site.phone} and we will help.
      </p>
      {digest && <p className="mt-2 font-mono text-[11px] text-subtle">Reference: {digest}</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <MagicButton type="button" onClick={() => retry()}>Try again</MagicButton>
        <MagicLink href={home} variant="accent">{homeLabel}</MagicLink>
      </div>
    </div>
  );
}
