"use server";

import { redirect } from "next/navigation";
import { authenticateMember, endMemberSession } from "./service";
import type { AccountFormState } from "./profile";

function value(form: FormData, name: string) {
  const field = form.get(name);
  return typeof field === "string" ? field : "";
}

function credentials(form: FormData) {
  return { email: value(form, "email").trim(), password: value(form, "password") };
}

function validLength({ email, password }: ReturnType<typeof credentials>): AccountFormState {
  if (email.length > 254) return { error: "Enter a valid email address.", fields: { email: "Use at most 254 characters." } };
  if (password.length > 128) return { error: "Check your password.", fields: { password: "Use at most 128 characters." } };
  return null;
}

export async function memberSignIn(_: AccountFormState, form: FormData): Promise<AccountFormState> {
  const data = credentials(form);
  const invalid = validLength(data);
  if (invalid) return invalid;
  const result = await authenticateMember("sign-in", data);
  if (result) return result;
  redirect("/account");
}

export async function memberSignUp(_: AccountFormState, form: FormData): Promise<AccountFormState> {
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
  redirect("/account");
}

export async function memberSignOut() {
  await endMemberSession();
  redirect("/account");
}
