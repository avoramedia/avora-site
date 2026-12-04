"use client";
import { useActionState } from "react";
import { requestRevision } from "@/app/portal/actions";

export function RevisionForm({ projectId }: { projectId: string }) {
  const [state, action, pending] = useActionState(requestRevision.bind(null, projectId), null);
  return (
    <form action={action} className="mt-6 space-y-3">
      <label htmlFor="body" className="sr-only">Revision request</label>
      <textarea id="body" name="body" rows={4} required placeholder="e.g. At 0:42, swap the kitchen shot for the wider angle."
        className="w-full rounded-xl border border-line bg-coal px-4 py-3 text-base outline-none focus:border-silver" />
      <button disabled={pending} className="rounded-full border border-ivory/40 px-6 py-3 text-sm hover:border-ivory disabled:opacity-60">{pending ? "Sending…" : "Send request"}</button>
      {state?.message && <p role="status" className={state.ok ? "text-silver" : "text-red-300"}>{state.message}</p>}
    </form>
  );
}
