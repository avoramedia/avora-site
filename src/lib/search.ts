// Forgiving address search and A-to-Z ordering for listing lists.

const ABBR: Record<string, string> = {
  street: "st", road: "rd", avenue: "ave", av: "ave", drive: "dr", lane: "ln", court: "ct", boulevard: "blvd", place: "pl",
  circle: "cir", parkway: "pkwy", highway: "hwy", terrace: "ter", trail: "trl", square: "sq", north: "n", south: "s", east: "e", west: "w",
};

/** Lowercase words with punctuation dropped and street words shortened, so "Oak Street" and "oak st." match. */
export function words(s: string): string[] {
  return s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).map((w) => ABBR[w] ?? w);
}

/** True when every word typed starts a word in the text, in any order: "oak 12" finds "12 Oak Street". */
export function matches(query: string, text: string): boolean {
  const want = words(query);
  if (!want.length) return true;
  const have = words(text);
  return want.every((w) => have.some((h) => h.startsWith(w)));
}

/** Alphabetical by street name, then house number: "8 Elm St" before "12 Oak Ln" before "40 Oak Ln". */
export function addressCompare(a: string, b: string): number {
  const split = (s: string) => { const m = s.trim().match(/^(\d+)\s*[a-z]?\b\s*(.*)$/i); return m ? { street: m[2], num: Number(m[1]) } : { street: s.trim(), num: 0 }; };
  const x = split(a), y = split(b);
  return x.street.localeCompare(y.street, undefined, { sensitivity: "base", numeric: true }) || x.num - y.num;
}
