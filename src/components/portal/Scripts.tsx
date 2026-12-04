"use client";
import { useState, useTransition } from "react";
import type { Script } from "@/lib/data";
import { reviewScript, saveScript } from "@/app/portal/actions";

type Mode = "edit" | "review" | "readonly";

function stateOf(s?: Script) {
  if (!s || !s.body.trim()) return { label: "Not written yet", cls: "border-line text-mist" };
  if (s.approved_at) return { label: "Approved ✓", cls: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" };
  if (s.client_note) return { label: "Changes requested", cls: "border-orange-400/40 bg-orange-400/10 text-orange-300" };
  return { label: "Waiting on approval", cls: "border-sky-400/40 bg-sky-400/10 text-sky-300" };
}

export function Scripts({ projectId, total, scripts, mode }: { projectId: string; total: number; scripts: Script[]; mode: Mode }) {
  const n = Math.max(total, ...scripts.map((s) => s.reel_no), 1);
  const [reel, setReel] = useState(() => {
    const firstOpen = Array.from({ length: n }, (_, i) => i + 1).find((r) => !scripts.find((s) => s.reel_no === r)?.approved_at);
    return firstOpen ?? 1;
  });
  const s = scripts.find((x) => x.reel_no === reel);
  const st = stateOf(s);
  return (
    <section id="scripts" className="mt-20 max-w-3xl scroll-mt-24">
      <h2 className="text-xl">Scripts</h2>
      <p className="mt-2 text-mist">
        {mode === "edit" ? "Write the script for each reel. The client gets to read it and approve it or ask for changes. Editing a script resets its approval." : "Here's what we plan to say and show in each reel. Approve it, or tell us what to change before we film."}
      </p>
      <div role="tablist" aria-label="Reels" className="mt-6 flex flex-wrap gap-2">
        {Array.from({ length: n }, (_, i) => i + 1).map((r) => {
          const t = stateOf(scripts.find((x) => x.reel_no === r));
          const on = r === reel;
          return (
            <button key={r} role="tab" aria-selected={on} onClick={() => setReel(r)}
              className={`rounded-full border px-4 py-1.5 text-sm transition ${on ? "border-ivory bg-ivory text-ink" : "border-line text-mist hover:border-ivory/40 hover:text-ivory"}`}>
              Reel {r}{t.label === "Approved ✓" ? " ✓" : t.label === "Changes requested" ? " •" : ""}
            </button>
          );
        })}
      </div>
      <div className="mt-4 rounded-2xl border border-line bg-coal/60 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`rounded-full border px-3 py-1 text-xs ${st.cls}`}>{st.label}</span>
          {s?.updated_at && s.body.trim() && <span className="text-xs text-mist">Updated {new Date(s.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
        </div>
        {s?.client_note && <p className="mt-4 rounded-xl border border-orange-400/30 bg-orange-400/5 px-4 py-3 text-sm"><b className="text-orange-300">Client asked:</b> <span className="whitespace-pre-wrap">{s.client_note}</span></p>}
        {mode === "edit" ? <Editor key={reel} projectId={projectId} reel={reel} script={s} /> : <Reader key={reel} projectId={projectId} reel={reel} script={s} canReview={mode === "review"} />}
      </div>
    </section>
  );
}

function Editor({ projectId, reel, script }: { projectId: string; reel: number; script?: Script }) {
  const [title, setTitle] = useState(script?.title ?? "");
  const [body, setBody] = useState(script?.body ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = title !== (script?.title ?? "") || body !== (script?.body ?? "");
  return (
    <div className="mt-4 grid gap-3">
      <label className="grid gap-1 text-sm text-mist">Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. 3 things buyers miss" className="rounded-xl border border-line bg-ink px-4 py-2.5 text-ivory outline-none focus:border-ivory/50" />
      </label>
      <label className="grid gap-1 text-sm text-mist">Script
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} placeholder={"HOOK:\n\nPOINTS:\n\nCTA:\n\nB-ROLL / SHOTS:"} className="rounded-xl border border-line bg-ink px-4 py-3 font-mono text-sm leading-relaxed text-ivory outline-none focus:border-ivory/50" />
      </label>
      <div className="flex items-center gap-3">
        <button disabled={!dirty || pending || !body.trim()} onClick={() => start(async () => setMsg(await saveScript(projectId, reel, title, body)))}
          className="rounded-full bg-ivory px-5 py-2 text-sm font-medium text-ink transition disabled:opacity-40">{pending ? "Saving…" : `Save Reel ${reel} script`}</button>
        {msg && <p role="status" className={`text-sm ${msg.ok ? "text-emerald-300" : "text-orange-300"}`}>{msg.message}</p>}
      </div>
    </div>
  );
}

function Reader({ projectId, reel, script, canReview }: { projectId: string; reel: number; script?: Script; canReview: boolean }) {
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  if (!script?.body.trim()) return <p className="mt-4 text-mist">Drew hasn&apos;t posted this script yet. You&apos;ll see it here as soon as it&apos;s ready.</p>;
  const send = (approve: boolean) => start(async () => { const r = await reviewScript(projectId, reel, approve, note); setMsg(r); if (r.ok) setAsking(false); });
  return (
    <div className="mt-4">
      {script.title && <h3 className="text-lg">{script.title}</h3>}
      <div className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-ivory/90">{script.body}</div>
      {canReview && !script.approved_at && !msg?.ok && (
        asking ? (
          <div className="mt-6 grid gap-3">
            <label className="grid gap-1 text-sm text-mist">What should we change?
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} className="rounded-xl border border-line bg-ink px-4 py-3 text-ivory outline-none focus:border-ivory/50" />
            </label>
            <div className="flex gap-3">
              <button disabled={pending} onClick={() => send(false)} className="rounded-full bg-ivory px-5 py-2 text-sm font-medium text-ink disabled:opacity-40">Send changes</button>
              <button onClick={() => setAsking(false)} className="rounded-full border border-line px-5 py-2 text-sm text-mist">Back</button>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap gap-3">
            <button disabled={pending} onClick={() => send(true)} className="rounded-full bg-emerald-300 px-5 py-2 text-sm font-medium text-ink disabled:opacity-40">Approve script</button>
            <button onClick={() => setAsking(true)} className="rounded-full border border-line px-5 py-2 text-sm text-ivory hover:border-ivory/40">Request changes</button>
          </div>
        )
      )}
      {msg && <p role="status" className={`mt-4 text-sm ${msg.ok ? "text-emerald-300" : "text-orange-300"}`}>{msg.message}</p>}
    </div>
  );
}
