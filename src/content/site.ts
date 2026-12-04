// All editable site content lives here: prices, packages, plans, availability and portfolio.

export const brand = {
  name: "Avora Media",
  email: "drew@avoramedia.co",
  instagram: "https://instagram.com/avora.media",
  tiktok: "https://www.tiktok.com/@avoramedia.co",
  facebook: "https://www.facebook.com/people/Avora-Media/61575353782521/",
  serviceArea: "Maryland and the DC/Baltimore region. Available to travel.",
  logo: "https://www.dropbox.com/scl/fi/e6f984abput61351ssqdk/Avora-Logo.png?rlkey=z6p2y49s0me7xxm4jtq3j4nmp&st=nfad3c5t&raw=1",
};

// Temporary: current videos are hosted on Dropbox. They move to R2 / Drive-backed hosting at launch.
const dbx = (path: string) => `https://www.dropbox.com/scl/fi/${path}&raw=1`;

export const heroReel = dbx("k0iq9kz5kbmbmjbseq03o/bezr-show-real-HD-1080p.mp4?rlkey=i99q3sg0p5nm9us4pr4pvd0ds&st=6e5dm2fr");

export type Listing = {
  slug: string;
  address: string;
  city: string;
  agent: string;
  video: string;
  tags: string[];
};

export const listings: Listing[] = [
  { slug: "217-steed-ln", address: "217 Steed Ln", city: "Maryland", agent: "Nicole Gentry", video: dbx("luvg4s2ltcl6kjz701xd4/217-Steed-ln-1.mp4?rlkey=wp092r8p7iz3wj32h5zf6qk6a&st=zalusayv"), tags: ["Listing film", "Drone"] },
  { slug: "5944-tomahawk-st", address: "5944 Tomahawk St", city: "Maryland", agent: "Kelley Thompson", video: dbx("fwn7jg2jw77ww8grb9ge0/5944-Tomahawk-St-v2.mp4?rlkey=tog5ctgi61eefd8ofk7fxqsl7&st=7jtwlqrl"), tags: ["Listing film", "Drone"] },
  { slug: "2802-haddaway", address: "2802 Haddaway", city: "Maryland", agent: "Tim Markland", video: dbx("0e646ba9ltf180ubhug48/2802-Haddaway-video.mp4?rlkey=e6m7jjxrcl23h0xagaw29oot2&st=s3whm9b3"), tags: ["Listing film", "Agent on camera"] },
  { slug: "3041-rocks-rd", address: "3041 Rocks Rd", city: "Maryland", agent: "", video: dbx("jz1etshsy43yt4encj9z7/3041-Rocks-Rd.mp4?rlkey=lrrk077y413cshcfzzstl6wxc&st=yiniqsog"), tags: ["Listing film"] },
];

export const brandWork = [
  { title: "Bagel Works Spotlight", kind: "Business spotlight", video: dbx("z2kiw1dmfcxama5x3wspm/Bagel-Works-Spotlight.mp4?rlkey=0re10jpt0tvjv52olj75qglv3&st=7jtwlqrl") },
  { title: "Armor", kind: "Brand film", video: dbx("xneijjk7c7y1r619icnlf/armor.mp4?rlkey=c6hjoqh0264vu4a4b5hig5qcd&st=4qis8pqe") },
];

export const clientLogos = [
  { name: "Cummings & Co. Realtors", src: "/cummings.png" },
  { name: "The TMA Connection", src: "/Tma.png" },
  { name: "Manny", src: "/Manny.png" },
  { name: "Diamond", src: "/diamond.png" },
  { name: "Jody", src: "/jody.png" },
];

export const services = [
  { title: "House Tours", body: "Cinematic walkthrough films with gimbal movement, graded and cut to music. Add drone or put the agent on camera.", from: "$300" },
  { title: "Signature Reels", body: "Vertical reels built for Instagram and TikTok, for listings, agents and businesses. Drone available.", from: "$325" },
  { title: "Monthly Content Plans", body: "A steady stream of reels every month for agents and businesses, with a quarterly brand video on Pro.", from: "$750/mo" },
  { title: "Agent on Camera", body: "Put yourself in the tour. Intros and walk-and-talks that build your personal brand with every listing.", from: "$400" },
  { title: "Business Videos", body: "New to working with us? Start with a try-it video, credited to your first month if you sign up for a plan.", from: "$250" },
  { title: "Editing Only", body: "Send your own footage and get back a polished edit, up to 60 seconds.", from: "$100" },
];

export type Pkg = { name: string; price: string; tagline: string; items: string[]; featured?: boolean };

// House tours (bookable online). Homes over ~4,000 sq ft add $75.
export const packages: Pkg[] = [
  { name: "Walkthrough", price: "$300", tagline: "The cinematic tour.", items: ["Cinematic walkthrough film", "Gimbal movement, graded and cut to music", "Horizontal for MLS and YouTube"] },
  { name: "Walkthrough + Drone", price: "$400", tagline: "Show the lot and the neighborhood.", items: ["Everything in Walkthrough", "Drone aerials of the home and area"] },
  { name: "Walkthrough + Agent", price: "$400", tagline: "Put your face on the listing.", items: ["Everything in Walkthrough", "Agent on camera intro and walk-and-talk"] },
  { name: "Walkthrough + Agent + Drone", price: "$475", tagline: "The complete listing film.", featured: true, items: ["Everything in Walkthrough", "Agent on camera", "Drone aerials"] },
];
export const largeHomeFee = { threshold: "4,000 sq ft", price: "+$75" };

export const singleVideos = [
  { name: "Signature Reel", price: "$325", note: "+$100 with drone" },
  { name: "3 Reel Bundle", price: "$850", note: "Drone included" },
  { name: "5 Reel Bundle", price: "$1,350", note: "Drone included" },
  { name: "Try-it Video (new businesses)", price: "$250", note: "Credited to your first month if you sign up for a plan" },
  { name: "Editing Only", price: "$100", note: "Your footage, up to 60 seconds" },
];

export const monthlyPlans = [
  { name: "Starter", price: "$750", per: "/mo", items: ["3 reels a month"] },
  { name: "Growth", price: "$1,350", per: "/mo", items: ["6 reels a month"], featured: true },
  { name: "Pro", price: "$2,100", per: "/mo", items: ["10 reels a month", "A brand video every quarter"] },
];
export const planTerms = "For agents and businesses. 3-month minimum.";

export const steps = [
  { n: "01", title: "Book online", body: "Pick a package and an open time. You get a confirmation and it's on our calendar instantly." },
  { n: "02", title: "We shoot", body: "We arrive on time and capture everything in one visit." },
  { n: "03", title: "We edit", body: "Color graded, cut to music, captioned. Track progress from your portal." },
  { n: "04", title: "Download from your portal", body: "Every film and reel in one place, ready to post. No more hunting through Drive links." },
];

export const faqs = [
  { q: "How do I book?", a: "Use Book a Shoot, pick a package and an open time. Repeat clients can book from their portal in a few taps." },
  { q: "How fast is delivery?", a: "You can track every project in your portal, and we email you the moment your files are ready." },
  { q: "How do I get my files?", a: "Everything is delivered to your private client portal. Watch, download single files or everything at once." },
  { q: "Do you work with businesses, not just agents?", a: "Yes. Monthly plans and reels are for agents and businesses alike. New businesses can start with a $250 try-it video." },
  { q: "Do you offer revisions?", a: "Yes. Request changes right from your portal, with timestamps, and we'll take care of them." },
  { q: "What areas do you serve?", a: "Maryland and the surrounding region. We travel for larger projects." },
  { q: "What should the home look like on shoot day?", a: "Show-ready: lights on, counters clear, cars out of the driveway. We send a prep checklist when you book." },
];

// Booking availability (Eastern time). Drew can change these.
export const booking = {
  daysAhead: 21,
  minNoticeHours: 24,
  workDays: [1, 2, 3, 4, 5, 6], // Mon–Sat
  startTimes: ["09:00", "11:30", "14:00", "16:30"],
  addOns: [] as string[],
  sizes: ["Under 4,000 sq ft", "Over 4,000 sq ft (+$75)"],
};

// Booking menu: content types first, then the specific option (a dropdown) inside each type.
export type BookOption = { name: string; price: string };
export type BookCategory = { key: string; title: string; blurb: string; needsShoot: boolean; askSize?: boolean; options: BookOption[]; note?: string };

export const bookingMenu: BookCategory[] = [
  { key: "real-estate", title: "Real Estate", blurb: "Cinematic house tours, with drone and agent on camera options.", needsShoot: true, askSize: true,
    options: packages.map((p) => ({ name: p.name, price: p.price })), note: `Homes over ${largeHomeFee.threshold} add ${largeHomeFee.price.replace("+", "")}.` },
  { key: "reels", title: "Social Reels", blurb: "Vertical reels for agents and businesses, single or bundled.", needsShoot: true,
    options: [
      { name: "Signature Reel", price: "$325" },
      { name: "Signature Reel + Drone", price: "$425" },
      { name: "3 Reel Bundle (drone included)", price: "$850" },
      { name: "5 Reel Bundle (drone included)", price: "$1,350" },
    ] },
  { key: "plans", title: "Monthly Content", blurb: "Reels every month for agents and businesses. 3-month minimum.", needsShoot: true,
    options: monthlyPlans.map((p) => ({ name: `${p.name} plan: ${p.items.join(" + ")}`, price: `${p.price}${p.per}` })), note: "Pick a time for your first shoot. We'll plan the rest of the month together." },
  { key: "business", title: "Business Video", blurb: "New business? Start with a try-it video.", needsShoot: true,
    options: [{ name: "Try-it Video", price: "$250" }], note: "Credited to your first month if you sign up for a plan." },
  { key: "editing", title: "Editing Only", blurb: "Send your footage, get a polished edit back.", needsShoot: false,
    options: [{ name: "Editing Only (up to 60 sec)", price: "$100" }], note: "No shoot needed. We'll send you an upload link." },
];

export const bookableNames = bookingMenu.flatMap((c) => c.options.map((o) => o.name));

// Portfolio, all vertical 9:16 films (2160x3840). Replace Dropbox links with web-sized copies before launch.
export const work = [
  ...listings.map((l) => ({ title: l.address, subtitle: l.agent ? `Listed by ${l.agent}` : "", tag: "House tour", video: l.video })),
  ...brandWork.map((b) => ({ title: b.title, subtitle: "", tag: b.kind, video: b.video })),
];

// Short descriptions shown under each bookable option.
export const optionDetails: Record<string, string[]> = Object.fromEntries(packages.map((p) => [p.name, p.items.filter((i) => !i.startsWith("Everything in"))]));
