"use client";
import { useActionState } from "react";
import { setAdminPassword } from "../portal/actions";

export function SetPassword() {
  const [state, action, pending] = useActionState(setAdminPassword, null);
  return (
    <details className="rounded-3xl border border-line bg-coal/60 p-5">
      <summary className="cursor-pointer text-sm">🔑 Set or change your admin password</summary>
      <form action={action} className="mt-4 max-w-md space-y-3">
        <input aria-label="New password" name="password" type="password" required minLength={10} autoComplete="new-password" placeholder="New password (10+ characters)"
          className="w-full rounded-xl border border-line bg-coal px-4 py-3 text-base outline-none focus:border-silver" />
        <input aria-label="Confirm password" name="confirm" type="password" required autoComplete="new-password" placeholder="Type it again"
          className="w-full rounded-xl border border-line bg-coal px-4 py-3 text-base outline-none focus:border-silver" />
        <button disabled={pending} className="press rounded-full bg-ivory px-6 py-3 text-sm font-medium text-ink disabled:opacity-60">{pending ? "Saving…" : "Save password"}</button>
        {state?.message && <p role="status" className={state.ok ? "text-silver" : "text-red-300"}>{state.message}</p>}
      </form>
    </details>
  );
}
