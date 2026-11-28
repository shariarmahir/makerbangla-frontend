import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountLoading, MemberPortal } from "@/components/account/member-portal";
import { getMember } from "@/lib/account/service";

export const metadata: Metadata = {
  title: "Create a Makerbangla account",
  description: "Create an account for your engineering studies, lab work, and projects.",
  alternates: { canonical: "/account/signup" },
  robots: { index: false, follow: true },
};

async function SignupContent() {
  if (await getMember()) redirect("/account");
  return <MemberPortal create />;
}

export default function SignupPage() {
  return <Suspense fallback={<AccountLoading />}><SignupContent /></Suspense>;
}
