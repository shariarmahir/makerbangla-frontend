"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "./icon";
import { changePassword, clearChat, clearSampleData, exportBackup, saveDeliveryFees, signOutEverywhere, updateProfile } from "@/lib/admin/actions/settings";
import { maxDeliveryFee, type DeliveryOption } from "@/lib/site";
import { ImagePicker } from "./image-picker";
import { Btn, ConfirmButton, download, Field, input, useAction } from "./kit";
import { Card } from "./ui";
import { dhakaDate } from "@/lib/utils";

export function ProfileForm({ name, title, photo, isAdmin }: { name: string; title: string; photo?: string; isAdmin: boolean }) {
  const [img, setImg] = useState(photo ?? "");
  const { pending, exec } = useAction();
  return (
    <Card title="Profile">
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          exec(() => updateProfile({ ...Object.fromEntries(new FormData(e.currentTarget)), photo: img }), "Profile saved");
        }}
      >
        <Field label="Profile picture" className="sm:col-span-2"><ImagePicker name="photo" value={img} onChange={setImg} round /></Field>
        <Field label="Name"><input name="name" required maxLength={80} defaultValue={name} readOnly={!isAdmin} className={input} /></Field>
        <Field label={isAdmin ? "Title" : "Designation"} hint={isAdmin ? undefined : "Set by the super admin."}><input name="title" required maxLength={80} defaultValue={title} readOnly={!isAdmin} className={input} /></Field>
        <div className="flex justify-end sm:col-span-2"><Btn type="submit" tone="primary" disabled={pending}><Icon name="bookmark-check" className="size-4" /> Save profile</Btn></div>
      </form>
    </Card>
  );
}

export function PasswordForm() {
  const router = useRouter();
  const { pending, exec } = useAction();
  return (
    <Card title="Password">
      <form
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const r = await exec(() => changePassword(Object.fromEntries(new FormData(form))), "Password changed — other devices were signed out");
          if (r.ok) form.reset();
        }}
      >
        <Field label="Current password"><input name="current" type="password" required autoComplete="current-password" className={input} /></Field>
        <Field label="New password" hint="At least 10 characters."><input name="next" type="password" required minLength={10} autoComplete="new-password" className={input} /></Field>
        <Field label="Repeat new password"><input name="confirm" type="password" required minLength={10} autoComplete="new-password" className={input} /></Field>
        <div className="flex flex-wrap justify-between gap-2">
          <ConfirmButton icon={false} label="Sign out everywhere" confirm="Sign out all devices" onConfirm={() => exec(() => signOutEverywhere()).then((r) => r.ok && router.push("/account/team"))} className="h-10 px-4" />
          <Btn type="submit" tone="primary" disabled={pending}><Icon name="key" className="size-4" /> Change password</Btn>
        </div>
      </form>
    </Card>
  );
}

/** Owner only. Checkout, manual orders, /info and the top ticker all read these; placed orders keep their fee. */
export function DeliveryFeesForm({ options }: { options: DeliveryOption[] }) {
  const { pending, exec } = useAction();
  return (
    <Card title="Delivery fees">
      <form
        className="grid gap-3 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          exec(() => saveDeliveryFees(Object.fromEntries(new FormData(e.currentTarget))), "Delivery fees saved");
        }}
      >
        {options.map((option) => (
          <Field key={option.id} label={`${option.label} (BDT)`} hint={option.note}>
            <input name={option.id} type="number" inputMode="numeric" required min={0} max={maxDeliveryFee} step={1} defaultValue={option.fee} className={input} />
          </Field>
        ))}
        <p className="text-[12px] text-subtle sm:col-span-2">Charged on new orders straight away. Orders already placed keep the fee they were placed with. Use 0 for free.</p>
        <div className="flex justify-end"><Btn type="submit" tone="primary" disabled={pending}><Icon name="truck" className="size-4" /> Save fees</Btn></div>
      </form>
    </Card>
  );
}

export function DataTools() {
  const { pending, exec } = useAction();
  return (
    <Card title="Data">
      <ul className="divide-y divide-line" id="data">
        <li className="flex flex-wrap items-center gap-3 py-3.5 first:pt-0">
          <Icon name="delete" className="size-5 text-brand" />
          <span className="min-w-0 flex-1"><b className="block text-[13px] text-ink">Clear sample data</b><span className="text-[12px] text-subtle">Removes the example orders, expenses, leads, team, tasks and traffic. Your products, banners and real records stay.</span></span>
          <ConfirmButton icon={false} label="Clear sample data" confirm="Yes, clear it" onConfirm={() => exec(() => clearSampleData(), "Sample data cleared")} className="h-10 px-4" />
        </li>
        <li className="flex flex-wrap items-center gap-3 py-3.5">
          <Icon name="hard-drive-download" className="size-5 text-brand" />
          <span className="min-w-0 flex-1"><b className="block text-[13px] text-ink">Download backup</b><span className="text-[12px] text-subtle">Everything as one JSON file (passwords are never included).</span></span>
          <Btn disabled={pending} onClick={() => exec(() => exportBackup()).then((r) => r.ok && download(`makerbangla-backup-${dhakaDate()}.json`, r.data, "application/json"))}>Download</Btn>
        </li>
        <li className="flex flex-wrap items-center gap-3 py-3.5">
          <Icon name="message-square-x" className="size-5 text-brand" />
          <span className="min-w-0 flex-1"><b className="block text-[13px] text-ink">Clear team chat</b><span className="text-[12px] text-subtle">Deletes the chat history for everyone.</span></span>
          <ConfirmButton icon={false} label="Clear chat" confirm="Clear for everyone" onConfirm={() => exec(() => clearChat(), "Chat cleared")} className="h-10 px-4" />
        </li>
        <li className="flex flex-wrap items-center gap-3 py-3.5 last:pb-0">
          <Icon name="layers" className="size-5 text-brand" />
          <span className="min-w-0 flex-1"><b className="block text-[13px] text-ink">Backend</b><span className="text-[12px] text-subtle">Data is kept in this server&apos;s data folder until the MakerBangla backend API is connected.</span></span>
        </li>
      </ul>
    </Card>
  );
}
