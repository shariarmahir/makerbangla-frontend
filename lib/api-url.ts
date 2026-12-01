import "server-only";

const loopback = new Set(["127.0.0.1", "localhost", "[::1]"]);

/**
 * Whether the server may call the API at this URL. Production needs HTTPS — except for an API on the same machine
 * (the single-VPS setup: Next.js → http://127.0.0.1:4000), where the request never leaves the server.
 */
export function apiTransportOk(url: URL) {
  if (process.env.NODE_ENV !== "production") return true;
  return url.protocol === "https:" || (url.protocol === "http:" && loopback.has(url.hostname));
}
