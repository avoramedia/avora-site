"use client";
import { useActionState } from "react";
import { addProject } from "./actions";

export function AddProject({ packages }: { packages: string[] }) {
  const [state, action, pending] = useActionState(addProject, null);
  const input = "rounded-lg border border-line bg-ink px-3 py-2.5 text-sm outline-none focus:border-silver";
  return (
    <details className="rounded-3xl border border-line bg-coal/60 p-5">
      <summary className="cursor-pointer text-sm">➕ Add a project for a client (for shoots booked by text or phone)</summary>
      <form action={action} className="mt-5 grid gap-3 md:grid-cols-5">
        <input name="name" placeholder="Client name" required className={input} />
        <input name="email" type="email" placeholder="Client email (optional)" className={input} />
        <input name="address" placeholder="Property address" required className={input} />
        <select name="package" className={input}>{[...packages, "Custom"].map((p) => <option key={p}>{p}</option>)}</select>
        <button disabled={pending} className="rounded-full bg-ivory px-5 py-2.5 text-sm font-medium text-ink disabled:opacity-60">Add</button>
        {state?.message && <p className={`md:col-span-5 text-sm ${state.ok ? "text-silver" : "text-red-300"}`}>{state.message}</p>}
      </form>
    </details>
  );
}
