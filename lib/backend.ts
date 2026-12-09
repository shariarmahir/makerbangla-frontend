import "server-only";
import { headers } from "next/headers";
import { cacheLife, cacheTag } from "next/cache";
import { apiTransportOk } from "@/lib/api-url";
import { clientIp } from "@/lib/rate-limit";
import { products, type Product } from "@/lib/data/catalog";
import type { ProductDetails } from "@/lib/product-details";

type BackendResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fields?: Record<string, string>; status: number };

export const hasBackend = () => Boolean(process.env.API_URL);

/**
 * Product lookup for content pages (recipes, guides, projects, challenges, articles): live backend prices when
 * API_URL is set. If the API is unreachable it falls back to the built-in catalog so a learning page still renders
 * (checkout re-prices every line on the server either way).
 */
export async function productLookup(): Promise<(slug: string) => Product | undefined> {
  let list: Product[];
  try {
    list = await storeProducts();
  } catch (error) {
    console.error("[makerbangla] catalog unavailable, using the built-in list", error);
    list = products;
  }
  const bySlug = new Map(list.map((product) => [product.slug, product]));
  return (slug) => bySlug.get(slug);
}

export async function storeProducts(): Promise<Product[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  if (!hasBackend()) return products;
  const items: Product[] = [];
  let total = 0;
  do {
    const result = await backendRequest<{ total: number; items: Product[] }>(`/products?limit=200&offset=${items.length}`);
    if (!result.ok) throw new Error(result.error);
    total = result.data.total;
    if (!result.data.items.length) break;
    items.push(...result.data.items);
  } while (items.length < total);
  return items;
}

/** Product page content (description, connection diagram, code). Empty without the backend or when not written yet. */
export async function productDetails(slug: string): Promise<ProductDetails> {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  if (!hasBackend() || !/^[\w-]{1,80}$/.test(slug)) return {};
  const result = await backendRequest<{ product: { details?: ProductDetails } }>(`/products/${encodeURIComponent(slug)}`);
  return result.ok ? (result.data.product.details ?? {}) : {};
}

export async function backendRequest<T>(
  path: string,
  options: { body?: unknown; token?: string; method?: string; checkoutKey?: string } = {},
): Promise<BackendResult<T>> {
  const unavailable = { ok: false, error: "This service is temporarily unavailable. Please try again.", status: 503 } as const;
  const api = process.env.API_URL;
  if (!api) return unavailable;
  try {
    const base = new URL(api);
    if (!apiTransportOk(base)) return unavailable;
    const url = new URL(path, base);
    if (url.origin !== base.origin) return unavailable;
    const requestHeaders = new Headers();
    const hasBody = options.body !== undefined;
    if (hasBody && !(options.body instanceof FormData)) requestHeaders.set("content-type", "application/json");
    if (options.token) requestHeaders.set("authorization", `Bearer ${options.token}`);
    const key = process.env.INTERNAL_API_KEY;
    if (key) requestHeaders.set("x-internal-key", key);
    if (key && (hasBody || options.method === "POST")) {
      const incoming = await headers();
      requestHeaders.set("x-client-ip", clientIp(incoming));
      const country = process.env.VERCEL ? incoming.get("x-vercel-ip-country") : undefined;
      if (country && /^[A-Z]{2}$/i.test(country)) requestHeaders.set("x-client-country", country);
    }
    if (options.checkoutKey) requestHeaders.set("idempotency-key", options.checkoutKey);
    const response = await fetch(url, {
      method: options.method ?? (hasBody ? "POST" : "GET"),
      headers: requestHeaders,
      body: options.body instanceof FormData ? options.body : (hasBody ? JSON.stringify(options.body) : undefined),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 204) return { ok: true, data: null as T };
    const result = await response.json() as { ok?: boolean; error?: string; fields?: Record<string, string>; data?: T } | null;
    if (response.ok && result?.ok && "data" in result) return { ok: true, data: result.data as T };
    if (response.status >= 400 && response.status < 500 && result?.ok === false && typeof result.error === "string") {
      return { ok: false, status: response.status, error: result.error, fields: result.fields };
    }
    return unavailable;
  } catch {
    return unavailable;
  }
}
