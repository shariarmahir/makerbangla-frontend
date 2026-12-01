"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copies one code example to the clipboard; the label confirms for two seconds. */
export function CopyCode({ source, label }: { source: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(source);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          setCopied(false);
        }
      }}
      aria-label={`Copy ${label}`}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-bold text-white/85 ring-1 ring-white/20 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-accent-yellow"
    >
      {copied ? <Check aria-hidden className="size-3.5 text-accent-yellow" /> : <Copy aria-hidden className="size-3.5" />}
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
