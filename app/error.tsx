"use client";

import { ErrorView } from "@/components/layout/error-view";

/** Catches failures in the store and dashboard layouts themselves (the root layout stays). */
export default function RootError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <main id="main" className="flex-1">
      <ErrorView error={error} retry={retry} />
    </main>
  );
}
