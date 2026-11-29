import type { Metadata } from "next";
import { MemberRecoveryForm } from "@/components/account/member-form";

export const metadata: Metadata = {
  title: "Reset your Makerbangla password",
  robots: { index: false, follow: true },
  referrer: "no-referrer",
};

export default function RecoverAccountPage() {
  return (
    <div className="container-x py-10 sm:py-16">
      <section className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-9">
        <MemberRecoveryForm />
      </section>
    </div>
  );
}
