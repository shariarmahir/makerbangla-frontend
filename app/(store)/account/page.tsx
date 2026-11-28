import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountLoading, MemberHome, MemberPortal } from "@/components/account/member-portal";
import { getMember } from "@/lib/account/service";

export const metadata: Metadata = {
  title: "Sign in to Makerbangla",
  description: "Sign in to your Makerbangla engineering account.",
  alternates: { canonical: "/account" },
  robots: { index: false, follow: true },
};

async function AccountContent() {
  const member = await getMember();
  return member ? <MemberHome member={member} /> : <MemberPortal />;
}

export default function AccountPage() {
  return <Suspense fallback={<AccountLoading />}><AccountContent /></Suspense>;
}
