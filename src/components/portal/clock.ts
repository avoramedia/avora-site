/** 75.4 -> "1:15" */
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

/** Jump a film on the page to a moment and start it. */
export function seekFilm(fileId: string, at: number) {
  const v = document.getElementById(`film-${fileId}`) as HTMLVideoElement | null;
  if (!v) return;
  v.scrollIntoView({ behavior: "smooth", block: "center" });
  const go = () => { v.currentTime = at; v.play().catch(() => {}); };
  if (v.readyState >= 1) go(); else { v.addEventListener("loadedmetadata", go, { once: true }); v.load(); }
}
