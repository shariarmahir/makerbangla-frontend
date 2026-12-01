"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useState, useSyncExternalStore } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { MagicButton } from "@/components/ui/magic-button";
import { completeMemberPasswordReset, memberSignIn, memberSignUp, requestMemberPasswordReset } from "@/lib/account/actions";
import { engineeringPaths, memberAccessPath } from "@/lib/account/profile";

const field = "h-12 min-w-0 w-full rounded-xl border border-line bg-soft/45 px-3.5 text-base text-ink outline-none placeholder:text-subtle/75 focus:border-brand focus:bg-white focus:ring-3 focus:ring-brand/15 aria-invalid:border-sale";
const tab = "rounded-lg px-2 py-2.5 hover:text-brand-strong aria-[current=page]:bg-white aria-[current=page]:text-brand-strong aria-[current=page]:shadow-sm";

function subscribeToFragment(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

function returnFragment(next: string | undefined, hash: string) {
  // Shared project payloads belong in the browser, outside the auth request.
  return next && hash ? hash : "";
}

export function MemberAccessTabs({ create, next }: { create: boolean; next?: string }) {
  const fragment = useSyncExternalStore(subscribeToFragment, () => returnFragment(next, window.location.hash), () => "");
  return (
    <nav aria-label="Account access" className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-soft p-1 text-center text-sm font-bold text-subtle">
      <a href={memberAccessPath("/account", next) + fragment} aria-current={create ? undefined : "page"} className={tab}>Sign in</a>
      <a href={memberAccessPath("/account/signup", next) + fragment} aria-current={create ? "page" : undefined} className={tab}>Create account</a>
    </nav>
  );
}

export function MemberContinue({ next }: { next: string }) {
  useEffect(() => {
    window.location.replace(next + window.location.hash);
  }, [next]);
  return (
    <div className="container-x py-12 text-sm">
      <p role="status" className="mb-3 font-semibold text-subtle">Opening the Learning Hub…</p>
      <a href={next} className="font-bold text-brand-strong underline">Continue to the Learning Hub</a>
    </div>
  );
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-ink">{label}</label>
      {children}
      {error ? <p id={`${id}-message`} className="mt-1.5 text-sm font-medium text-sale">{error}</p> : hint && <p id={`${id}-message`} className="mt-1.5 text-sm text-subtle">{hint}</p>}
    </div>
  );
}

function PasswordField({ id, label, create, error }: { id: string; label: string; create: boolean; error?: string }) {
  const [visible, setVisible] = useState(false);
  const hint = create && id === "password" ? "Use at least 15 characters. A passphrase works well." : undefined;
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <div className="relative">
        <input id={id} name={id} type={visible ? "text" : "password"} autoComplete={create ? "new-password" : "current-password"} maxLength={128} minLength={create ? 15 : undefined} required aria-invalid={Boolean(error)} aria-describedby={error || hint ? `${id}-message` : undefined} className={`${field} pr-12`} />
        <button type="button" aria-controls={id} aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`} onClick={() => setVisible((value) => !value)} className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-subtle hover:text-brand-strong focus-visible:outline-2 focus-visible:outline-brand">
          {visible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
        </button>
      </div>
    </Field>
  );
}

export function MemberForm({ create, next }: { create: boolean; next?: string }) {
  const [state, dispatch, pending] = useActionState(create ? memberSignUp : memberSignIn, null);
  const destination = state?.destination;
  useEffect(() => {
    if (destination) window.location.replace(destination + returnFragment(destination, window.location.hash));
  }, [destination]);
  const errors = state?.fields;
  const invalid = (name: string) => ({ "aria-invalid": Boolean(errors?.[name]), "aria-describedby": errors?.[name] ? `${name}-message` : undefined });

  return (
    <form action={dispatch} onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      if (returnFragment(next, window.location.hash)) form.set("preserveFragment", "1");
      startTransition(() => dispatch(form));
    }} className="space-y-4" aria-busy={pending}>
      {next && <input type="hidden" name="next" value={next} />}
      {create && <Field id="name" label="Full name" error={errors?.name}>
        <input id="name" name="name" autoComplete="name" minLength={2} maxLength={80} required placeholder="Your name" {...invalid("name")} className={field} />
      </Field>}
      <Field id="email" label="Email address" error={errors?.email}>
        <input id="email" name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required placeholder="you@example.com" {...invalid("email")} className={field} />
      </Field>
      {create && <div className="grid gap-4 sm:grid-cols-2">
        <Field id="path" label="I’m a…" error={errors?.path}>
          <select id="path" name="path" defaultValue="" required {...invalid("path")} className={field}>
            <option value="" disabled>Select your role</option>
            {Object.entries(engineeringPaths).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field id="discipline" label="Engineering field (optional)" error={errors?.discipline}>
          <input id="discipline" name="discipline" maxLength={80} placeholder="e.g. Electrical engineering" {...invalid("discipline")} className={field} />
        </Field>
      </div>}
      <PasswordField id="password" label="Password" create={create} error={errors?.password} />
      {create && <PasswordField id="confirm" label="Confirm password" create error={errors?.confirm} />}
      {state?.error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-sale">{state.error}</p>}
      {create && <p className="text-sm leading-relaxed text-subtle">By creating an account, you agree to the <Link href="/policies#terms" className="font-bold text-brand-strong underline underline-offset-2">Terms &amp; Conditions</Link> and acknowledge the <Link href="/policies#privacy" className="font-bold text-brand-strong underline underline-offset-2">Privacy Policy</Link>.</p>}
      <MagicButton type="submit" variant="accent" className="w-full" faceClassName="min-h-12 w-full" disabled={pending}>
        {pending ? <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" /> : null}
        {pending ? (create ? "Creating account…" : "Signing in…") : (create ? "Create account" : "Sign in")}
        {!pending && <ArrowRight aria-hidden className="size-4" />}
      </MagicButton>
    </form>
  );
}

export function MemberRecoveryForm() {
  const token = useSyncExternalStore(subscribeToFragment, () => window.location.hash.slice(1), () => "");
  const [request, requestReset, requesting] = useActionState(requestMemberPasswordReset, null);
  const [reset, completeReset, resetting] = useActionState(completeMemberPasswordReset, null);
  const state = token ? reset : request;
  const pending = token ? resetting : requesting;
  const completed = state && "done" in state;

  return (
    <>
      <h1 className="text-3xl font-black tracking-tight text-ink sm:text-4xl">{token ? "Choose a new password" : "Reset your password"}</h1>
      {completed ? (
        <p role="status" className="mt-5 rounded-xl bg-soft p-4 text-sm leading-relaxed text-ink-2">
          {token ? "Your password has been updated. Sign in again with your new password." : "If this email belongs to an active account, you’ll receive a reset link. Check your spam folder if it takes a few minutes."}
        </p>
      ) : (
        <form action={token ? completeReset : requestReset} className="mt-6 space-y-4" aria-busy={pending}>
          {token ? (
            <>
              <input type="hidden" name="token" value={token} />
              <PasswordField id="password" label="New password" create />
              <PasswordField id="confirm" label="Confirm new password" create />
            </>
          ) : (
            <Field id="email" label="Account email">
              <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className={field} />
            </Field>
          )}
          {state && "error" in state && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-sale">{state.error}</p>}
          <MagicButton type="submit" variant="accent" className="w-full" faceClassName="min-h-12 w-full" disabled={pending}>
            {pending ? "Please wait…" : token ? "Change password" : "Send reset link"}
          </MagicButton>
        </form>
      )}
      <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-line pt-4 text-sm font-bold text-brand-strong">
        <Link href="/account" className="hover:underline">Back to sign-in</Link>
        {token && !completed
          ? <a href="/account/recover" className="hover:underline">Request a new link</a>
          : <Link href="/contact" className="hover:underline">Account help</Link>}
      </div>
    </>
  );
}
