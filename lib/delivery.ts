import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { readDb } from "@/lib/admin/db";
import { backendRequest, hasBackend } from "@/lib/backend";
import { defaultDeliveryOptions, withFees, type DeliveryOption } from "@/lib/site";

export const deliveryTag = "delivery-fees";

async function load(): Promise<DeliveryOption[]> {
  "use cache";
  cacheTag(deliveryTag);
  cacheLife("hours");
  if (!hasBackend()) return withFees((await readDb()).deliveryFees);
  const result = await backendRequest<{ deliveryOptions: { id: string; fee: number }[] }>("/site");
  if (!result.ok) throw new Error(result.error); // thrown, so a failure is never cached
  return withFees(Object.fromEntries(result.data.deliveryOptions.map(({ id, fee }) => [id, fee])));
}

/**
 * Delivery options with the fees the owner set in Dashboard → Settings (backend when API_URL is set, else the
 * built-in store). Saving fees calls `updateTag(deliveryTag)`. If the backend can't be reached the defaults are shown;
 * the backend re-checks the total at checkout, so a stale fee can never be charged silently.
 */
export async function getDeliveryOptions(): Promise<DeliveryOption[]> {
  try {
    return await load();
  } catch (error) {
    console.error("[makerbangla] delivery fees unavailable, showing defaults", error);
    return defaultDeliveryOptions.map((option) => ({ ...option }));
  }
}
