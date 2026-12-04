"use client";
import { useActionState } from "react";
import { sendLoginLink } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(sendLoginLink, null);
  return (
    <form action={action} className="mt-10 space-y-4">
      <label htmlFor="email" className="block text-sm text-mist">Email</label>
      <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@brokerage.com"
        className="w-full rounded-xl border border-line bg-coal px-4 py-4 text-base outline-none transition-colors focus:border-silver" />
      <button disabled={pending} className="press shine w-full rounded-full bg-ivory py-4 text-sm font-medium text-ink disabled:opacity-60">
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>
      {state?.message && <p role="status" className={state.ok ? "text-silver" : "text-red-300"}>{state.message}</p>}
    </form>
  );
}
