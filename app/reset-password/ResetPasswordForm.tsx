"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Message = { text: string; success: boolean } | null;

export default function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const router = useRouter();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirmPassword) {
      setMessage({ text: "The passwords do not match.", success: false });
      return;
    }

    setBusy(true);
    setMessage(null);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);

    if (error) {
      setMessage({ text: "Could not update your password. Please try again.", success: false });
      return;
    }

    setMessage({ text: "Your password has been updated.", success: true });
    window.setTimeout(() => {
      router.push("/");
      router.refresh();
    }, 900);
  }

  return <form onSubmit={submit} className="mt-6 grid gap-4">
    <label className="grid gap-1 text-sm">New password
      <input className="field" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} />
    </label>
    <label className="grid gap-1 text-sm">Confirm new password
      <input className="field" type="password" autoComplete="new-password" minLength={6} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
    </label>
    {message && <p role={message.success ? "status" : "alert"} className={message.success ? "status-success text-sm" : "status-error text-sm"}>{message.text}</p>}
    <button className="button w-full" disabled={busy}>{busy ? <><span className="spinner" aria-hidden="true" />Updating password…</> : "Update password"}</button>
  </form>;
}
