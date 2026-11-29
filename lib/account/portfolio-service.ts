import "server-only";
import { cache } from "react";
import { z } from "zod";
import { refresh } from "next/cache";
import { currentToken, requestAccount } from "./service";
import { handlePattern, portfolioSchema, publicPortfolioSchema } from "./portfolio";

/** One portfolio read per request, shared by the header avatar and the account page. */
export const getPortfolio = cache(async () => {
  const token = await currentToken();
  if (!token) return null;
  const result = await requestAccount("portfolio", portfolioSchema, { token });
  return result.ok ? result.data : null;
});

export async function getPublicPortfolio(handle: string) {
  if (!handlePattern.test(handle)) return null;
  const result = await requestAccount(`portfolio/public/${handle}`, publicPortfolioSchema);
  return result.ok ? result.data : null;
}

export async function updatePortfolio(path: string, method: "POST" | "PATCH" | "DELETE", message: string, body?: object | FormData) {
  const token = await currentToken();
  if (!token) return { error: "Sign in to update your portfolio." };
  const payload = body instanceof FormData ? { form: body } : { body };
  const result = await requestAccount(path, z.null(), { ...payload, method, token });
  if (!result.ok) return { error: result.error };
  refresh();
  return { message };
}
