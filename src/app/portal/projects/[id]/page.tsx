import { connection } from "next/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getViewer, projectForViewer, projectFiles, revisionsFor, scriptsFor } from "@/lib/data";
import { hasFiles, isLocked } from "@/lib/paid";
import { getCheckout, hasPendingPayment } from "@/lib/stripe";
import { markPaidFromSession } from "@/lib/payments";
import { stripeEnabled } from "@/lib/config";
import { Scripts } from "@/components/portal/Scripts";
import { demoMode, env } from "@/lib/config";
import { signedFileLink } from "@/lib/fileLink";
import { StatusTrack, fmtDate } from "@/components/portal/Status";
import { Gallery, type GalleryGroup } from "@/components/portal/Gallery";
import { RevisionForm } from "@/components/portal/RevisionForm";
import { RevisionList } from "@/components/portal/RevisionList";
import { listings } from "@/content/site";
import { openRevisions } from "@/lib/revision";

export default async function ProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ as?: string; view?: string; paid?: string; payerror?: string }> }) {
  await connection();
  const { id } = await params;
  const signedIn = await getViewer();
  if (!signedIn) redirect(`/portal/login?next=${encodeURIComponent(`/portal/projects/${id}`)}`);
  // Admins: ?view=client shows the page exactly the way the client sees it (read-only).
  const sp = await searchParams;
  const preview = signedIn.isAdmin && sp.view === "client"; // read-only look at the client's page
  const actAsClient = demoMode && sp.as === "client"; // preview mode only: try the page as a client would use it
  const viewer = preview || actAsClient ? { ...signedIn, isAdmin: false } : signedIn;
  const p = await projectForViewer(id); // clients see their own; admins see any
  if (!p) notFound();
  // Back from Stripe checkout: ask Stripe about the session so a card payment unlocks right away (the webhook does it too).
  let paymentPending = false;
  if (sp.paid && p.paid_at === null && stripeEnabled) {
    const s = await getCheckout(env.stripeKey, sp.paid).catch(() => null);
    if (s && (s.metadata?.project_id ?? s.client_reference_id) === p.id) {
      if (await markPaidFromSession(s)) p.paid_at = new Date().toISOString();
      else paymentPending = true; // bank payment still clearing
    }
  }
  // A bank payment can take days to clear: keep showing "processing" (not a second Pay button) until it does.
  if (!paymentPending && p.paid_at === null && stripeEnabled && p.price && hasFiles(p) && !(viewer.isAdmin && !preview)) {
    paymentPending = await hasPendingPayment(env.stripeKey, p.id);
  }
  const revisions = await revisionsFor(p.id, viewer.isAdmin);
  const scripts = p.kind === "monthly" ? await scriptsFor(p.id) : [];

  // Unpaid: the client (and Drew's client view) gets no file links at all. The file routes refuse them too.
  const locked = isLocked(p) && hasFiles(p);
  const lockedForViewer = locked && !viewer.isAdmin;
  let groups: GalleryGroup[] = [];
  let filesError = false;
  let lockedCounts = { films: 0, photos: 0 };
  if (lockedForViewer) {
    const raw = await projectFiles(p).catch(() => []);
    const all = raw.flatMap((g) => g.files);
    lockedCounts = { films: all.filter((f) => f.mimeType.startsWith("video/")).length, photos: all.filter((f) => f.mimeType.startsWith("image/")).length };
  } else try {
    const raw = await projectFiles(p);
    // Signed /files/ links are served by the Worker straight from Drive (see src/lib/fileLink.ts).
    const secret = env.supabaseService;
    const src = (f: { id: string; name: string }) => (secret ? signedFileLink(secret, f.id, f.name) : Promise.resolve(`/api/files/${p.id}/${f.id}`));
    groups = await Promise.all(raw.map(async (g) => ({
      folder: g.folder,
      files: await Promise.all(g.files.map(async (f) => ({
        id: f.id, name: f.name, mimeType: f.mimeType, size: Number(f.size ?? 0),
        src: demoMode ? (f.mimeType.startsWith("video/") ? listings[0].video : "") : await src(f),
        thumb: demoMode ? "" : `/api/thumb/${p.id}/${f.id}`,
        w: f.videoMediaMetadata?.width ?? f.imageMediaMetadata?.width, h: f.videoMediaMetadata?.height ?? f.imageMediaMetadata?.height,
        secs: f.videoMediaMetadata?.durationMillis ? Number(f.videoMediaMetadata.durationMillis) / 1000 : undefined,
      }))),
    })));
  } catch { filesError = true; }

  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-28 md:px-8 md:pt-36">
      {preview && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-300/30 bg-sky-300/10 px-4 py-3 text-sm text-sky-100">
          <span>👀 Client view. This is what your client sees.</span>
          <Link href={`/portal/projects/${p.id}`} className="rounded-full bg-ivory px-4 py-1.5 font-medium text-ink">Back to admin view</Link>
        </div>
      )}
      <Link href={preview ? `/portal?as=${p.client_id}` : "/portal"} className="text-sm text-mist hover:text-ivory">← All projects</Link>
      <div className="mt-6 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">{p.package}{p.add_ons.length ? ` + ${p.add_ons.join(", ")}` : ""}</p>
          <h1 className="display mt-3 text-5xl md:text-7xl">{p.address}</h1>
          {p.kind !== "monthly" && <p className="mt-3 text-mist">Shoot: {fmtDate(p.shoot_at)}</p>}
        </div>
      </div>
      {p.kind === "monthly" ? (
        <div className="mt-10 max-w-2xl">
          <div className="flex gap-2">
            {Array.from({ length: p.reels_total ?? 0 }, (_, i) => <span key={i} className={`h-2.5 flex-1 rounded-full ${i < (p.reels_done ?? 0) ? "bg-sky-300" : "bg-ivory/10"}`} />)}
          </div>
          <p className="mt-3 text-sm text-mist">{(p.reels_done ?? 0) >= (p.reels_total ?? 0) ? `All ${p.reels_total} reels ready ✓` : `${p.reels_done ?? 0} of ${p.reels_total} reels ready · each one appears below as soon as it's done`}</p>
        </div>
      ) : <div className="mt-10 max-w-2xl"><StatusTrack status={p.status} /></div>}
      {openRevisions(p) > 0 && (
        <p className="mt-6 inline-flex items-center gap-3 rounded-full bg-orange-300/10 px-4 py-2 text-sm text-orange-100">
          <span className="size-2 animate-pulse rounded-full bg-orange-300" />
          {viewer.isAdmin && !preview ? `In revision · ${openRevisions(p)} open ${openRevisions(p) === 1 ? "request" : "requests"}` : "Revision in progress. We'll email you when the updated files are ready."}
        </p>
      )}

      <section className="mt-16">
        {lockedForViewer ? (
          <Locked projectId={p.id} amount={stripeEnabled ? p.price ?? null : null} pending={paymentPending} payError={!!sp.payerror} invoiceUrl={p.invoice_url ?? null} films={lockedCounts.films} photos={lockedCounts.photos} preview={preview} />
        ) : !hasFiles(p) ? (
          <div className="rounded-2xl border border-line bg-coal p-8">
            <h2 className="text-xl">Your files will appear here</h2>
            <p className="mt-2 max-w-lg text-mist">As soon as your photos and films are ready, they show up on this page and we email you.</p>
          </div>
        ) : filesError ? (
          <p className="rounded-2xl border border-line p-8 text-mist">We couldn&apos;t load your files right now. Refresh in a moment, or email drew@avoramedia.co.</p>
        ) : (
          <>
          {!locked && p.paid_at && p.invoice_url && (
            <p className="mb-6 flex flex-wrap items-center gap-3 text-sm">
              <span className="rounded-full bg-emerald-300/10 px-3 py-1 text-emerald-100">Paid ✓</span>
              <a href={p.invoice_url} target="_blank" rel="noreferrer" className="rounded-full border border-line px-4 py-1.5 hover:border-ivory">View invoice ↗</a>
            </p>
          )}
          {locked && <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-amber-300/10 px-4 py-2 text-sm text-amber-100">🔒 Not marked paid yet. The client sees these files locked.</p>}
          <Gallery groups={groups} title={p.address} projectId={p.id} notes={revisions} canComment={!viewer.isAdmin && !preview} />
          </>
        )}
      </section>

      {p.kind === "monthly" && <Scripts projectId={p.id} total={p.reels_total ?? 0} scripts={scripts} mode={viewer.isAdmin ? "edit" : preview ? "readonly" : "review"} />}

      {viewer.isAdmin ? (
        <section className="mt-20 max-w-2xl">
          <h2 className="text-xl">Change requests{revisions.length ? ` · ${revisions.length}` : ""}</h2>
          {revisions.length ? <RevisionList items={revisions} /> : <p className="mt-2 text-mist">No change requests from the client yet.</p>}
        </section>
      ) : hasFiles(p) && !lockedForViewer && (
        <section className="mt-20 max-w-2xl">
          <h2 className="text-xl">Need a change?</h2>
          <p className="mt-2 text-mist">Each film includes one round of revisions. Easiest way: pause a film where you want a change and tap <b className="text-ivory">Add a note</b>. Your note is pinned to that moment. For anything general, write it here.</p>
          {preview ? <p className="mt-6 rounded-xl border border-dashed border-line px-4 py-3 text-sm text-mist">The client&apos;s change request box shows here.</p> : <RevisionForm projectId={p.id} />}
          {revisions.length > 0 && <><h3 className="mt-10 text-sm text-mist">Your requests</h3><RevisionList items={revisions} /></>}
        </section>
      )}
    </main>
  );
}


/** What a client sees on delivered work that isn't paid yet: no player, no downloads, and a way to pay. */
function Locked({ projectId, amount, pending, payError, invoiceUrl, films, photos, preview }: { projectId: string; amount: number | null; pending: boolean; payError: boolean; invoiceUrl: string | null; films: number; photos: number; preview: boolean }) {
  const what = [films && `${films} ${films === 1 ? "film" : "films"}`, photos && `${photos} ${photos === 1 ? "photo" : "photos"}`].filter(Boolean).join(" and ");
  const btn = "press rounded-full bg-ivory px-6 py-3 font-medium text-ink";
  return (
    <div className="rounded-2xl border border-line bg-coal p-8">
      <p className="text-3xl" aria-hidden>🔒</p>
      <h2 className="mt-3 text-xl">{what ? `Your ${what} ${films + photos === 1 ? "is" : "are"} ready` : "Your files are ready"}</h2>
      {pending ? (
        <p className="mt-2 max-w-lg text-mist">Thanks! Your payment is processing. Bank payments take a few days to clear, and your files unlock automatically the moment it does.</p>
      ) : (
        <p className="mt-2 max-w-lg text-mist">{amount ? "Pay below and your files unlock instantly." : "Unlocks once your invoice is paid."}</p>
      )}
      {payError && <p role="alert" className="mt-3 text-sm text-red-300">We couldn&apos;t open checkout just now. Try again in a minute, or email drew@avoramedia.co.</p>}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        {pending ? null : amount ? (
          preview ? <span className={btn}>Pay ${amount.toLocaleString("en-US")}</span> : <a href={`/api/pay/${projectId}`} className={btn}>Pay ${amount.toLocaleString("en-US")}</a>
        ) : invoiceUrl ? (
          <a href={invoiceUrl} target="_blank" rel="noreferrer" className={btn}>Pay invoice ↗</a>
        ) : (
          <p className="text-sm text-mist">{preview ? "Add the amount (or a Wave link) in Admin to show a Pay button here." : "Your invoice is on its way by email."}</p>
        )}
        <a href="mailto:drew@avoramedia.co" className="text-sm text-mist underline underline-offset-4 hover:text-ivory">Questions? Email Drew</a>
      </div>
    </div>
  );
}
