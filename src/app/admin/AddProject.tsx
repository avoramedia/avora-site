"use client";
import { useActionState, useEffect, useState } from "react";
import { addProject } from "./actions";
import { Select, type OptGroup } from "@/components/ui/Select";
import { AddressInput } from "@/app/book/AddressInput";

type C = { id: string; name: string; email: string | null };
const NEW = "__new";

/** Add a shoot booked by text or phone: pick an existing client (or add a new one), the address and the package. */
export function AddProject({ packages, clients }: { packages: OptGroup[]; clients: C[] }) {
  const [state, action, pending] = useActionState(addProject, null);
  const [client, setClient] = useState(clients[0]?.id ?? NEW);
  const [pkg, setPkg] = useState(packages[0]?.options[0]?.value ?? "Custom");
  const [address, setAddress] = useState("");
  useEffect(() => { if (state?.ok) setAddress(""); }, [state]);
  const input = "w-full rounded-xl border border-line bg-ink px-3 py-2.5 text-sm outline-none focus:border-silver";
  const isNew = client === NEW;
  return (
    <details className="rounded-3xl border border-line bg-coal/60 p-5">
      <summary className="cursor-pointer text-sm">➕ Add a project for a client (for shoots booked by text or phone)</summary>
      <form action={action} className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="add-client" className="mb-2 block text-sm text-mist">Client</label>
          <Select id="add-client" value={client} onChange={setClient}
            options={[{ value: NEW, label: "＋ New client", hint: "Type their name (email optional)" }, ...(clients.length ? [{ group: "Current clients", options: clients.map((c) => ({ value: c.id, label: c.name, hint: c.email ?? "No email yet" })) }] : [])]} />
          {!isNew && <input type="hidden" name="client_id" value={client} />}
        </div>
        <div>
          <label htmlFor="add-package" className="mb-2 block text-sm text-mist">Package</label>
          <Select id="add-package" name="package" value={pkg} onChange={setPkg} options={packages} />
        </div>
        {isNew && (
          <>
            <input name="name" placeholder="New client's name" aria-label="New client's name" required className={input} />
            <input name="email" type="email" placeholder="Their email (optional, add later)" aria-label="New client's email" className={input} />
          </>
        )}
        {pkg === "Monthly content"
          ? <p className="rounded-xl border border-sky-300/20 bg-sky-300/5 px-4 py-3 text-sm text-sky-100 md:col-span-2">Opens this month&apos;s project for that client, with one Drive folder per reel. Reels per month come from their plan under Clients.</p>
          : <div className="md:col-span-2"><AddressInput label="Address" value={address} onChange={setAddress} onPick={() => {}} /></div>}
        <div className="flex items-center gap-4 md:col-span-2">
          <button disabled={pending} className="press rounded-full bg-ivory px-6 py-2.5 text-sm font-medium text-ink disabled:opacity-60">{pending ? "Adding…" : "Add project"}</button>
          {state?.message && <p role="status" className={`text-sm ${state.ok ? "text-silver" : "text-red-300"}`}>{state.message}</p>}
        </div>
      </form>
    </details>
  );
}
