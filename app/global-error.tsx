"use client";

import "./globals.css";
import { ErrorView } from "@/components/layout/error-view";

/** Last resort when the root layout itself fails: it replaces the root layout, so it brings <html> and <body>. */
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col font-sans">
        <main id="main" className="flex-1">
          <ErrorView error={error} retry={retry} />
        </main>
      </body>
    </html>
  );
}
