"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { MagicButton } from "@/components/ui/magic-button";
import { memberSignIn, memberSignUp } from "@/lib/account/actions";
import { engineeringPaths } from "@/lib/account/profile";

const field = "h-12 min-w-0 w-full rounded-xl border border-line bg-soft/45 px-3.5 text-base text-ink outline-none placeholder:text-subtle/75 focus:border-brand focus:bg-white focus:ring-3 focus:ring-brand/15 aria-invalid:border-sale";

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

export function MemberForm({ create }: { create: boolean }) {
  const [state, dispatch, pending] = useActionState(create ? memberSignUp : memberSignIn, null);
  const errors = state?.fields;
  const invalid = (name: string) => ({ "aria-invalid": Boolean(errors?.[name]), "aria-describedby": errors?.[name] ? `${name}-message` : undefined });

  return (
    <form action={dispatch} onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      startTransition(() => dispatch(form));
    }} className="space-y-4" aria-busy={pending}>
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
      {create && <p className="text-sm leading-relaxed text-subtle">By creating an account, you agree to the <Link href="/terms" className="font-bold text-brand-strong underline underline-offset-2">Terms</Link> and acknowledge the <Link href="/privacy" className="font-bold text-brand-strong underline underline-offset-2">Privacy Policy</Link>.</p>}
      <MagicButton type="submit" variant="accent" className="w-full" faceClassName="min-h-12 w-full" disabled={pending}>
        {pending ? <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" /> : null}
        {pending ? (create ? "Creating account…" : "Signing in…") : (create ? "Create account" : "Sign in")}
        {!pending && <ArrowRight aria-hidden className="size-4" />}
      </MagicButton>
    </form>
  );
}
