"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { hasBackend } from "@/lib/backend";
import { authenticateMember, endMemberSession, requestAccount } from "./service";
import { learningDestination, type AccountFormState } from "./profile";

function value(form: FormData, name: string) {
  const field = form.get(name);
  return typeof field === "string" ? field : "";
}

function credentials(form: FormData) {
  return { email: value(form, "email").trim(), password: value(form, "password") };
}

function finishMemberAccess(form: FormData): AccountFormState {
  const destination = learningDestination(value(form, "next"));
  if (destination && value(form, "preserveFragment") === "1") return { destination };
  redirect(destination ?? "/account");
}

/** Customer accounts live in the backend; until it is connected, say so and point the team to their own sign-in. */
const accountsClosed: AccountFormState = { error: "Customer accounts open soon. Shop owner or team member? Use Team login at makerbangla.com/admin." };

function validLength({ email, password }: ReturnType<typeof credentials>): AccountFormState {
  if (email.length > 254) return { error: "Enter a valid email address.", fields: { email: "Use at most 254 characters." } };
  if (password.length > 128) return { error: "Check your password.", fields: { password: "Use at most 128 characters." } };
  return null;
}

export async function memberSignIn(_: AccountFormState, form: FormData): Promise<AccountFormState> {
  if (!hasBackend() && process.env.NODE_ENV === "production") return accountsClosed;
  const data = credentials(form);
  const invalid = validLength(data);
  if (invalid) return invalid;
  const result = await authenticateMember("sign-in", data);
  if (result) return result;
  return finishMemberAccess(form);
}

export async function memberSignUp(_: AccountFormState, form: FormData): Promise<AccountFormState> {
  if (!hasBackend() && process.env.NODE_ENV === "production") return accountsClosed;
  const data = credentials(form);
  const invalid = validLength(data);
  if (invalid) return invalid;
  if (data.password !== value(form, "confirm")) {
    return { error: "Check your password confirmation.", fields: { confirm: "The passwords don't match." } };
  }
  const name = value(form, "name").trim();
  const path = value(form, "path");
  const discipline = value(form, "discipline").trim();
  if (name.length > 80 || path.length > 24 || discipline.length > 80) return { error: "Check the length of your profile details." };
  const result = await authenticateMember("sign-up", { ...data, name, path, discipline });
  if (result) return result;
  return finishMemberAccess(form);
}

export async function memberSignOut() {
  await endMemberSession();
  redirect("/account");
}

type RecoveryState = { done: true } | { error: string } | null;

export async function requestMemberPasswordReset(_: RecoveryState, form: FormData): Promise<RecoveryState> {
  const email = value(form, "email").trim();
  if (!email || email.length > 254) return { error: "Enter a valid email address." };
  const result = await requestAccount("password-reset/request", z.null(), { body: { email } });
  return result.ok ? { done: true } : { error: result.error };
}

export async function completeMemberPasswordReset(_: RecoveryState, form: FormData): Promise<RecoveryState> {
  const token = value(form, "token");
  const password = value(form, "password");
  if (password.length > 128) return { error: "Use at most 128 characters." };
  if (password !== value(form, "confirm")) return { error: "The passwords don't match." };
  if (!token || token.length > 160) return { error: "Request a new password reset link." };
  const result = await requestAccount("password-reset/complete", z.null(), { body: { token, password } });
  return result.ok ? { done: true } : { error: result.error };
}
