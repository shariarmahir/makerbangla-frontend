import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountLoading, MemberPortal } from "@/components/account/member-portal";
import { MemberContinue } from "@/components/account/member-form";
import { learningDestination, type AccountSearchParams } from "@/lib/account/profile";
import { getMember } from "@/lib/account/service";

export const metadata: Metadata = {
  title: "Create a Makerbangla account",
  description: "Create an account for your engineering studies, lab work, and projects.",
  alternates: { canonical: "/account/signup" },
  robots: { index: false, follow: true },
};

async function SignupContent({ searchParams }: { searchParams: AccountSearchParams }) {
  const [member, query] = await Promise.all([getMember(), searchParams]);
  const next = learningDestination(query.next);
  if (member) {
    if (next) return <MemberContinue next={next} />;
    redirect("/account");
  }
  return <MemberPortal create next={next} />;
}

export default function SignupPage({ searchParams }: { searchParams: AccountSearchParams }) {
  return <Suspense fallback={<AccountLoading />}><SignupContent searchParams={searchParams} /></Suspense>;
}
