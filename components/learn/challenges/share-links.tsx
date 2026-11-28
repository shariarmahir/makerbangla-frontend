"use client";

import { ChevronDown, Copy, Mail, Share2 } from "lucide-react";
import { useState } from "react";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

type ShareTarget = { title: string; path: string };

const control = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-bold text-ink transition hover:border-brand hover:text-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function canonicalLink(path: string) {
  const base = new URL(site.url);
  const link = new URL(path, base);
  return link.origin === base.origin && (link.protocol === "https:" || link.protocol === "http:") ? link.href : base.origin;
}

export function ShareLinks({ title, path, className }: ShareTarget & { className?: string }) {
  return (
    <details className={cn("group/share relative w-fit rounded-xl border border-line bg-white text-ink", className)}>
      <summary aria-label={`Share ${title}`} className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3 text-sm font-bold hover:text-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
        <Share2 aria-hidden className="size-4 text-brand-strong" /> Share
        <ChevronDown aria-hidden className="ml-auto size-4 text-subtle transition group-open/share:rotate-180" />
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-[min(19rem,calc(100vw-6rem))] rounded-xl border border-line bg-white p-3 shadow-xl">
        <ShareOptions title={title} path={path} />
      </div>
    </details>
  );
}

export function ShareOptions({ title, path, project = false }: ShareTarget & { project?: boolean }) {
  const [feedback, setFeedback] = useState("");
  const [showUrl, setShowUrl] = useState(false);
  const url = project && process.env.NODE_ENV === "development" && typeof window !== "undefined"
    ? new URL(path, window.location.origin).href
    : canonicalLink(path);
  const address = encodeURIComponent(url);
  const heading = encodeURIComponent(title);
  const messaging = [
    { label: "WhatsApp", href: `https://wa.me/?text=${heading}%20${address}` },
    { label: "Telegram", href: `https://t.me/share/url?url=${address}&text=${heading}` },
  ];
  const platforms = project ? messaging : [
    ...messaging,
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${address}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${address}` },
    { label: "X", href: `https://twitter.com/intent/tweet?text=${heading}&url=${address}` },
  ];

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("Link copied.");
      setShowUrl(false);
    } catch {
      setShowUrl(true);
      setFeedback("Select and copy the address below.");
    }
  }

  async function nativeShare() {
    if (typeof navigator.share !== "function") {
      await copyLink();
      return;
    }
    try {
      await navigator.share({ title, url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) await copyLink();
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={nativeShare} className={control}>
          <Share2 aria-hidden className="size-4" /> Share via device
        </button>
        <button type="button" onClick={copyLink} className={control}>
          <Copy aria-hidden className="size-4" /> Copy link
        </button>
        <a href={`mailto:?subject=${heading}&body=${address}`} className={control}>
          <Mail aria-hidden className="size-4" /> Email
        </a>
      </div>
      <ul aria-label="Share on social media" className="mt-2 flex flex-wrap gap-2">
        {platforms.map(({ label, href }) => (
          <li key={label}>
            <a href={href} className={control} target="_blank" rel="noopener noreferrer">{label}</a>
          </li>
        ))}
      </ul>
      <p role="status" className={feedback ? "mt-3 text-sm text-subtle" : "sr-only"}>{feedback}</p>
      {showUrl && (
        <input
          aria-label="Shareable page address"
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          className="mt-2 min-h-11 w-full rounded-lg border border-line px-3 text-sm focus-visible:outline-2 focus-visible:outline-brand"
        />
      )}
    </div>
  );
}
