import { readFile } from "node:fs/promises";
import path from "node:path";
import { dataDir } from "@/lib/admin/db";
import { apiTransportOk } from "@/lib/api-url";

/** Serves images uploaded from the dashboard (`.data/media`). Names are random hex, so they're cached forever. */
export async function GET(_: Request, { params }: RouteContext<"/media/[file]">) {
  const { file } = await params;
  if (!/^[a-f0-9]{32}\.webp$/.test(file)) return new Response("Not found", { status: 404 });
  // Dashboard and member photos live in the backend. In development without API_URL, try the local backend first.
  const strict = Boolean(process.env.API_URL);
  const api = process.env.API_URL ?? (process.env.NODE_ENV === "development" ? "http://127.0.0.1:4000" : undefined);
  if (api) {
    try {
      const url = new URL(`/media/${file}`, api);
      if (!apiTransportOk(url)) return new Response(null, { status: 503 });
      const upstream = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10_000) });
      if (upstream.ok && upstream.headers.get("content-type") === "image/webp") {
        return new Response(upstream.body, { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
      }
      if (strict && upstream.status !== 404) return new Response(null, { status: 503 });
    } catch {
      if (strict) return new Response(null, { status: 503 });
    }
  }
  try {
    const body = await readFile(path.join(dataDir, "media", file));
    return new Response(body, {
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
