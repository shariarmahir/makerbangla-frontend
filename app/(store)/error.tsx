"use client";

import { ErrorView } from "@/components/layout/error-view";

/** Store pages keep the header and footer when a page fails (e.g. the catalog API is down). */
export default function StoreError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorView error={error} retry={retry} />;
}
