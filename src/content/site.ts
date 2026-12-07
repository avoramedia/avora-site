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

// Light web copies live in /public/media (made with ffmpeg from the 4K masters). Dropbox is the fallback.
export const media = (slug: string) => ({ full: `/media/${slug}.mp4`, loop: `/media/${slug}-loop.mp4`, poster: `/media/${slug}.jpg` });
export const heroPoster = "/media/hero-reel.jpg";
export const heroLight = "/media/hero-reel.mp4";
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
  { title: "Bagel Works Spotlight", kind: "Brand content", video: dbx("z2kiw1dmfcxama5x3wspm/Bagel-Works-Spotlight.mp4?rlkey=0re10jpt0tvjv52olj75qglv3&st=7jtwlqrl") },
  { title: "Armor Mania Metal Fest", file: "armor", sub: "For Armored AF Foundation", kind: "Event", video: dbx("xneijjk7c7y1r619icnlf/armor.mp4?rlkey=c6hjoqh0264vu4a4b5hig5qcd&st=4qis8pqe") },
];

export const clientLogos = [
  { name: "Cummings & Co. Realtors", src: "/media/logos/cummings.webp" },
  { name: "The TMA Connection", src: "/media/logos/tma.webp" },
  { name: "Manny", src: "/media/logos/manny.webp" },
  { name: "Diamond", src: "/media/logos/diamond.webp" },
  { name: "Jody", src: "/media/logos/jody.webp" },
  { name: "Industry Vox", src: "/media/logos/industryvox.webp" },
  { name: "FIFINE", src: "/media/logos/fifine.webp" },
  { name: "Elite Spinal Health and Wellness", src: "/media/logos/elite.webp" },
  { name: "Black Oak Title", src: "/media/logos/blackoak.webp" },
  { name: "IK Multimedia", src: "/media/logos/ikmultimedia.webp" },
];

export const services = [
  { title: "House Tours", body: "Short-form walkthrough films for social, with gimbal movement, graded and cut to music. Add drone, and put the agent on camera.", from: "$325" },
    { title: "Monthly Content Plans", body: "A steady stream of reels every month for agents and businesses, with a quarterly brand video on Pro.", from: "$750/mo" },
  { title: "Agent on Camera", body: "Put yourself in the tour. Intros and walk-and-talks that build your personal brand with every listing.", from: "$475" },
  { title: "Brand Content", body: "Content and commercials for local businesses. Start with a try-it video, credited to your first month on a plan.", from: "$325" },
];

export type Pkg = { name: string; price: string; tagline: string; items: string[]; featured?: boolean };

// House tours (bookable online).
export const packages: Pkg[] = [
  { name: "Walkthrough", price: "$325", tagline: "The cinematic tour.", items: ["Vertical walkthrough for Instagram, TikTok and Reels", "Gimbal movement, graded and cut to music", "Horizontal version if you need one", "Delivered in 2 to 4 days"] },
  { name: "Walkthrough + Drone", price: "$425", tagline: "Show the lot and the neighborhood.", items: ["Everything in Walkthrough", "Drone aerials of the home and area"] },
  { name: "Walkthrough + Agent + Drone", price: "$475", tagline: "The complete listing film.", featured: true, items: ["Everything in Walkthrough", "Agent on camera", "Drone aerials"] },
];
export const largeHomeFee = { threshold: "4,000 sq ft", price: "+$75" };

export const singleVideos = [
  { name: "Signature Reel", price: "$325", note: "+$100 with drone" },
  { name: "Try-it Video (new businesses)", price: "Contact us", note: "Credited to your first month if you sign up for a plan" },
];

export const monthlyPlans = [
  { name: "Starter", price: "$750", per: "/mo", items: ["3 reels a month"] },
  { name: "Growth", price: "$1,350", per: "/mo", items: ["6 reels a month"], featured: true },
  { name: "Pro", price: "$2,100", per: "/mo", items: ["10 reels a month", "A brand video every quarter"] },
];
export const planTerms = "For agents and businesses. 3-month minimum.";
// What the site shows for monthly content: one starting price and a "Let's talk" request (no plan list, no shoot booking).
export const monthlyFrom = { price: "$1,000", per: "/mo", points: ["4 reels a month to start, shot and edited for you", "Social reels planned around your brand and goals (listing videos are booked separately)", "For agents and businesses. 3-month minimum."] };

export const steps = [
  { n: "01", title: "Book online", body: "Pick a package and an open time. You get a confirmation and it's on our calendar instantly." },
  { n: "02", title: "We shoot", body: "We arrive on time and capture everything in one visit." },
  { n: "03", title: "We edit", body: "Color graded, cut to music, captioned. Track progress from your portal." },
  { n: "04", title: "Download from your portal", body: "Every film and reel in one place, ready to post. No more hunting through Drive links." },
];

export const faqs = [
  { q: "How do I book?", a: "Use Book a Shoot, pick a package and an open time. Repeat clients can book from their portal in a few taps." },
  { q: "How fast is delivery?", a: "Usually 2 to 4 days after the shoot. You can track every project in your portal, and we email you the moment your files are ready." },
  { q: "How do I get my files?", a: "Everything is delivered to your private client portal. Watch, download single files or everything at once." },
  { q: "Do you work with businesses, not just agents?", a: "Yes. Monthly plans and reels are for agents and businesses alike. New businesses can start with a try-it video. Get in touch and we'll plan it with you." },
  { q: "Do you offer revisions?", a: "Yes. Request changes right from your portal, with timestamps, and we'll take care of them." },
  { q: "What areas do you serve?", a: "Maryland and the surrounding region. We travel for larger projects." },
  { q: "What should the home look like on shoot day?", a: "Show-ready: lights on, counters clear, cars out of the driveway. We send a prep checklist when you book." },
];

// Booking availability (Eastern time). Drew can change these.
export const booking = {
  daysAhead: 21,
  minNoticeHours: 24,
  workDays: [1, 2, 4, 5], // Mon, Tue, Thu, Fri (Wednesdays are podcast days with Tim; no Saturdays)
  firstStart: "10:00", // earliest a shoot can start
  lastStart: "16:00", // latest a shoot can start
  stepMinutes: 30, // offered start times are this far apart
  bufferMinutes: 30, // breathing room on top of drive time, before and after every shoot
  unknownTravelMinutes: 30, // drive time to assume when an address can't be found
  leaveHome: "09:00", // with a home base set, the first shoot of the day leaves time to drive from home
  home: null as null | { label: string; lat: number; lon: number },
  // How long each shoot blocks your calendar (minutes): 1.5 hours base, more for drone / agent on camera. Big homes add largeHomeMinutes.
  shootMinutes: {
    "Walkthrough": 90, "Walkthrough + Drone": 120, "Walkthrough + Agent + Drone": 150,
    "Signature Reel": 90, "Signature Reel + Drone": 120, "Try-it Video (new businesses)": 90,
  } as Record<string, number>,
  defaultShootMinutes: 90,
  largeHomeMinutes: 30,
  addOns: [] as string[],
  sizes: ["Under 4,000 sq ft", "Over 4,000 sq ft (+$75)"],
};

// Booking menu: content types first, then the specific option (a dropdown) inside each type.
export type BookOption = { name: string; price: string; inquiry?: boolean }; // inquiry: a request with no price or time picked
export type BookCategory = { key: string; title: string; blurb: string; needsShoot: boolean; askSize?: boolean; inquiry?: boolean; options: BookOption[]; note?: string };

export const bookingMenu: BookCategory[] = [
  { key: "real-estate", title: "Real Estate", blurb: "Cinematic house tours, with drone and agent on camera options.", needsShoot: true, askSize: true,
    options: packages.map((p) => ({ name: p.name, price: p.price })) },
  { key: "brand", title: "Brand Content", blurb: "Social reels and content for businesses and agents, made for Instagram and TikTok.", needsShoot: true,
    options: [
      { name: "Signature Reel", price: "$325" },
      { name: "Signature Reel + Drone", price: "$425" },
      { name: "Try-it Video (new businesses)", price: "Contact us", inquiry: true },
    ], note: "New business? The try-it video is credited to your first month if you sign up for a monthly plan." },
  { key: "plans", title: "Monthly Content", blurb: "Reels every month for agents and businesses. 3-month minimum.", needsShoot: false, inquiry: true,
    options: [{ name: "Monthly content", price: `Starting at ${monthlyFrom.price}${monthlyFrom.per}` }], note: "Tell us about your brand and goals. We'll reply with a plan that fits." },
];

export const bookableNames = bookingMenu.flatMap((c) => c.options.map((o) => o.name));

// Portfolio, all vertical 9:16 films (2160x3840). Replace Dropbox links with web-sized copies before launch.
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
export const work = [
  ...listings.map((l) => ({ title: l.address, subtitle: l.agent ? `Listed by ${l.agent}` : "", tag: "House tour", video: l.video, ...media(slug(l.address)) })),
  ...brandWork.map((b) => ({ title: b.title, subtitle: (b as { sub?: string }).sub ?? "", tag: b.kind, video: b.video, ...media((b as { file?: string }).file ?? slug(b.title)) })),
];

// Short descriptions shown under each bookable option.
export const optionDetails: Record<string, string[]> = Object.fromEntries(packages.map((p) => [p.name, p.items.filter((i) => !i.startsWith("Everything in"))]));
