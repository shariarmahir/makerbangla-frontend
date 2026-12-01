import { permanentRedirect } from "next/navigation";

/** All policies now live on one page (`lib/data/policies.ts`); keep the old URL working. */
export default function LegacyPolicyPage() {
  permanentRedirect("/policies#privacy");
}
