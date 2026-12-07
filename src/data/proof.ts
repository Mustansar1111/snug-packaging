/**
 * Social proof for the site. Everything here marked `placeholder: true` is an EXAMPLE, not a real customer.
 * Replace each entry with a real one (and set placeholder to false) before launch.
 * Placeholders only render when NEXT_PUBLIC_SHOW_PLACEHOLDERS=true, so they never reach the live site by accident.
 */

export type Logo = { name: string; placeholder: boolean };
/**
 * A customer review. Only add reviews a real customer wrote, with their permission.
 * `source` and `sourceUrl` point to where the review can be checked (Google, Trustpilot, an email
 * you can show on request), which is what makes a review believable to buyers and to Google.
 */
export type Review = {
  quote: string;
  name: string;
  company: string;
  country: string;
  /** Where the review was left, e.g. "Google", "Trustpilot". */
  source?: string;
  /** Public link to the original review. */
  sourceUrl?: string;
  /** Star rating out of 5, only if the source shows one. */
  rating?: number;
  /** Month the review was written, e.g. "2026-12". */
  date?: string;
  placeholder: boolean;
};
export type Story = {
  brand: string;
  industry: string;
  country: string;
  problem: string;
  box: string;
  result: string;
  quote: string;
  slug: string;
  placeholder: boolean;
};

export const logos: Logo[] = [
  { name: "Your client", placeholder: true },
  { name: "Brand two", placeholder: true },
  { name: "Brand three", placeholder: true },
  { name: "Brand four", placeholder: true },
  { name: "Brand five", placeholder: true },
  { name: "Brand six", placeholder: true },
];

export const reviews: Review[] = [
  {
    quote: "Example review. Replace with a real customer's words about the proof, the print quality or the delivery.",
    name: "Customer name",
    company: "Company",
    country: "USA",
    placeholder: true,
  },
  {
    quote: "Example review. A short quote works best: one or two sentences about what the customer liked.",
    name: "Customer name",
    company: "Company",
    country: "UK",
    placeholder: true,
  },
  {
    quote: "Example review. Ask permission before you use a customer's name and company.",
    name: "Customer name",
    company: "Company",
    country: "Australia",
    placeholder: true,
  },
];

export const stories: Story[] = [
  {
    brand: "Example skincare brand",
    industry: "Cosmetics",
    country: "USA",
    problem: "What the brand needed, in one sentence.",
    box: "Soft-touch tuck boxes with gold foil",
    result: "What changed after the new boxes, ideally with a number.",
    quote: "A short quote from the founder goes here.",
    slug: "cosmetic-boxes",
    placeholder: true,
  },
  {
    brand: "Example coffee roaster",
    industry: "Coffee",
    country: "UK",
    problem: "What the brand needed, in one sentence.",
    box: "Kraft mylar pouches with a matte label",
    result: "What changed after the new packaging, ideally with a number.",
    quote: "A short quote from the founder goes here.",
    slug: "coffee-packaging",
    placeholder: true,
  },
  {
    brand: "Example clothing label",
    industry: "Apparel",
    country: "Australia",
    problem: "What the brand needed, in one sentence.",
    box: "Printed mailer boxes with inside print",
    result: "What changed after the new boxes, ideally with a number.",
    quote: "A short quote from the founder goes here.",
    slug: "mailer-boxes",
    placeholder: true,
  },
];

/**
 * Projects shown on /about. Two kinds:
 * - `kind: "example"`: an illustrative walk-through of a typical order. No brand, no quote, no results claim,
 *   and the page labels it "Example project". These are safe to show on the live site.
 * - `kind: "case-study"`: a real customer, used with their permission. Fill in `brand`, and add `quote` and
 *   `result` only if the customer said it. Once you have three real ones, delete the examples.
 */
export type Project = {
  kind: "example" | "case-study";
  title: string;
  /** Real customer name (case studies only). */
  brand?: string;
  industry: string;
  market: string;
  /** Category slug: links to /packaging/<slug> and picks the photo. */
  slug: string;
  /** Short spec lines: box, quantity, board, finish. */
  spec: { label: string; value: string }[];
  /** What happened, step by step, in plain words. */
  steps: string[];
  /** Customer's own words (case studies only). */
  quote?: string;
  /** A measured outcome the customer confirmed (case studies only). */
  result?: string;
};

export const projects: Project[] = [
  {
    kind: "example",
    title: "Launching a skincare line with 250 folding cartons",
    industry: "Cosmetics",
    market: "USA",
    slug: "cosmetic-boxes",
    spec: [
      { label: "Box", value: "Reverse tuck end cartons, 3 sizes" },
      { label: "Quantity", value: "250 of each size" },
      { label: "Board", value: "350gsm white card" },
      { label: "Finish", value: "Soft-touch matte with gold foil logo" },
    ],
    steps: [
      "A founder has a serum, a cream and a cleanser, and a launch date. There's a logo, but no dielines yet.",
      "The founder sends the bottle and jar sizes in mm. We suggest one carton style in three sizes so the range looks like a set, and send a free 3D mockup of each.",
      "Foil looked too busy on the small carton, so we move it to the logo only. The founder approves the flat proofs.",
      "Production runs 10 to 12 business days, then the cartons ship flat to the fulfilment address.",
    ],
  },
  {
    kind: "example",
    title: "Moving a candle shop from plain boxes to printed mailers",
    industry: "Candles",
    market: "UK",
    slug: "mailer-boxes",
    spec: [
      { label: "Box", value: "Roll end mailer boxes with a card insert" },
      { label: "Quantity", value: "500" },
      { label: "Board", value: "E-flute kraft corrugated" },
      { label: "Finish", value: "One-colour print outside, full colour inside" },
    ],
    steps: [
      "An online candle shop ships in plain brown boxes with paper fill, and a few jars arrive cracked.",
      "We measure the two jar sizes and add a die-cut insert so each jar sits still in transit, with one mailer that fits both.",
      "To keep the price down, the outside stays kraft with a one-colour logo, and the full-colour print goes on the inside where the customer sees it when they open it.",
      "They check the 3D mockup on a video call, approve the proof and order 500 to start.",
    ],
  },
  {
    kind: "example",
    title: "A small coffee roaster ordering its first branded bags",
    industry: "Coffee",
    market: "Australia",
    slug: "coffee-packaging",
    spec: [
      { label: "Pack", value: "Stand-up pouches with a degassing valve and zip" },
      { label: "Quantity", value: "100 of each of 2 sizes" },
      { label: "Material", value: "Kraft paper outside, foil-lined inside" },
      { label: "Finish", value: "Matte print with a blank spot for a roast-date label" },
    ],
    steps: [
      "A roaster sells at markets and online and wants bags that look like the brand, not a stock pouch with a sticker.",
      "They aren't sure how much of each size will sell, so they start at the minimum of 100 per size.",
      "We leave a clear panel on the back for a hand-written roast date, so one print run works for every blend.",
      "The proof is approved by email, and the bags go into production the same week.",
    ],
  },
];
