"use client";

import { ErrorView } from "@/components/layout/error-view";

/** A failing dashboard page keeps the sidebar and topbar, so the rest of the dashboard stays reachable. */
export default function DashboardError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorView error={error} retry={retry} home="/dashboard" homeLabel="Dashboard home" />;
}
