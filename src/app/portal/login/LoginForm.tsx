"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { sendLoginLink } from "../actions";
import { AdminLogin } from "./AdminLogin";

type State = { ok: boolean; message: string; email?: string } | null;

/** Email-link sign in. Once the link is sent, the page turns into clear next steps. */
export function LoginForm({ demo, expired, next }: { demo: boolean; expired: boolean; next?: string | null }) {
  const [state, action, pending] = useActionState<State, FormData>(sendLoginLink, null);
  const [again, setAgain] = useState(false);
  const sent = state?.ok && !again;
  return (
    <AnimatePresence mode="wait" initial={false}>
      {sent ? <Sent key="sent" email={state!.email!} onBack={() => setAgain(true)} resend={action} pending={pending} />
        : (
        <motion.div key="form" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
          <p className="eyebrow">Client portal</p>
          <h1 className="display mt-4 text-5xl md:text-6xl">Welcome <em>back.</em></h1>
          <p className="mt-4 text-mist">Enter the email you booked with. We&apos;ll email you a secure sign-in link, no password needed.</p>
          {demo && <p className="mt-4 rounded-lg border border-line px-3 py-2 text-sm text-mist">Sample mode: the portal isn&apos;t connected to its database yet, so you&apos;ll see example projects.</p>}
          {expired && <p role="alert" className="mt-4 text-red-300">That link didn&apos;t work or has expired. Send yourself a new one below.</p>}
          <form action={(f) => { setAgain(false); action(f); }} className="mt-10 space-y-4">
            {next && <input type="hidden" name="next" value={next} />}
            <label htmlFor="email" className="block text-sm text-mist">Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@brokerage.com" defaultValue={state?.email}
              className="w-full rounded-xl border border-line bg-coal px-4 py-4 text-base outline-none transition-colors focus:border-silver" />
            <button disabled={pending} className="press shine w-full rounded-full bg-ivory py-4 text-sm font-medium text-ink disabled:opacity-60">
              {pending ? "Sending…" : "Email me a sign-in link"}
            </button>
            {state?.message && !state.ok && <p role="alert" className="text-red-300">{state.message}</p>}
          </form>
          <AdminLogin />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Sent({ email, onBack, resend, pending }: { email: string; onBack: () => void; resend: (f: FormData) => void; pending: boolean }) {
  const calm = useReducedMotion();
  const [wait, setWait] = useState(30);
  const resent = useRef(false);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(t); }, [wait]);
  const domain = email.split("@")[1] ?? "";
  const inbox = /gmail|googlemail/.test(domain) ? { href: "https://mail.google.com/mail/u/0/#search/from%3Aavoramedia.co", label: "Open Gmail" }
    : /outlook|hotmail|live|msn/.test(domain) ? { href: "https://outlook.live.com/mail/", label: "Open Outlook" }
    : /yahoo/.test(domain) ? { href: "https://mail.yahoo.com/", label: "Open Yahoo Mail" }
    : /icloud|me\.com|mac\.com/.test(domain) ? { href: "https://www.icloud.com/mail", label: "Open iCloud Mail" } : null;
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} role="status" aria-live="polite">
      <motion.div className="grid size-16 place-items-center rounded-2xl bg-ivory text-ink"
        initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}>
        <motion.svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
          animate={calm ? {} : { y: [0, -3, 0] }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1 }}>
          <rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
        </motion.svg>
      </motion.div>
      <h1 className="display mt-8 text-5xl md:text-6xl">Check your <em>email.</em></h1>
      <p className="mt-4 text-mist">We sent a sign-in link to <b className="break-all text-ivory">{email}</b>.</p>

      <ol className="mt-8 space-y-3">
        {[
          <>Open the email from <b className="text-ivory">Avora Media</b> (login@avoramedia.co).</>,
          <>Tap the <b className="text-ivory">sign-in link</b> in that email.</>,
          <>You&apos;ll land in your portal. You can close this tab.</>,
        ].map((t, i) => (
          <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.1 }}
            className="flex gap-4 rounded-2xl border border-line bg-coal px-4 py-3.5 text-sm">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ivory/10 text-xs">{i + 1}</span><span className="text-mist">{t}</span>
          </motion.li>
        ))}
      </ol>

      {inbox && <a href={inbox.href} target="_blank" rel="noreferrer" className="press shine mt-8 block w-full rounded-full bg-ivory py-4 text-center text-sm font-medium text-ink">{inbox.label} ↗</a>}
      <p className="mt-6 text-sm text-mist">Don&apos;t see it within a minute? Check Spam or Promotions. The link works once and expires after an hour.</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        <form action={(f) => { resent.current = true; setWait(30); resend(f); }}>
          <input type="hidden" name="email" value={email} />
          <button disabled={wait > 0 || pending} className="text-ivory underline underline-offset-4 disabled:text-mist disabled:no-underline">
            {pending ? "Sending…" : wait > 0 ? `Resend link in ${wait}s` : resent.current ? "Resend again" : "Resend link"}
          </button>
        </form>
        <button type="button" onClick={onBack} className="text-mist underline underline-offset-4 hover:text-ivory">Use a different email</button>
      </div>
    </motion.div>
  );
}
