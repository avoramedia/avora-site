"use client";
import { useActionState, useState } from "react";
import { adminPasswordLogin } from "../actions";

export function AdminLogin() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(adminPasswordLogin, null);
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="mt-10 text-sm text-mist underline-offset-4 hover:text-ivory hover:underline">Admin sign-in with password</button>;
  return (
    <form action={action} className="mt-10 space-y-3 border-t border-line pt-8">
      <p className="text-sm text-mist">Admin sign-in</p>
      <input aria-label="Admin email" name="email" type="email" required autoComplete="username" placeholder="Admin email"
        className="w-full rounded-xl border border-line bg-coal px-4 py-3 text-base outline-none focus:border-silver" />
      <input aria-label="Password" name="password" type="password" required autoComplete="current-password" placeholder="Password"
        className="w-full rounded-xl border border-line bg-coal px-4 py-3 text-base outline-none focus:border-silver" />
      <button disabled={pending} className="press w-full rounded-full border border-ivory py-3 text-sm font-medium disabled:opacity-60">{pending ? "Signing in…" : "Sign in"}</button>
      {state?.message && <p role="status" className="text-red-300">{state.message}</p>}
    </form>
  );
}
