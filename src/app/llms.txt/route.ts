import { categories, featuredSlugs } from "@/data/categories";
import { posts } from "@/data/posts";
import { site } from "@/lib/site";

/** llms.txt (https://llmstxt.org): a plain-text map of the site for AI assistants and answer engines. Built at deploy time. */
export const dynamic = "force-static";

export function GET() {
  const u = (path: string) => `${site.url}${path}`;
  const featured = featuredSlugs.map((s) => categories.find((c) => c.slug === s)).filter((c) => c !== undefined);
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.name} is a custom packaging company with offices in the USA and the UK. Since ${site.founded} it has made custom printed boxes, bags and labels for brands in the USA, UK, Australia and Europe, from ${site.moq} units, with a free 3D mockup and digital proof before payment.`,
    "",
    "Key facts:",
    `- Founded: ${site.founded}`,
    `- Offices: ${site.offices.map((o) => `${o.street}, ${o.city}${o.region ? `, ${o.region}` : ""} ${o.postcode}, ${o.country}`).join("; ")}`,
    "- Ships to: USA, UK, Australia and Europe",
    `- Minimum order: ${site.moq} units for most styles`,
    `- Production time: ${site.turnaround} after the customer approves the proof`,
    "- Free before payment: 3D mockup, design help, digital proof",
    `- Pricing: quote only (no public price list); replies by email ${site.quoteReply}, ${site.quoteReplyDays}`,
    "- Sizes accepted in inches, centimetres or millimetres",
    `- Contact: ${site.email}, ${site.phone} (phone and WhatsApp)`,
    "",
    "## Company",
    `- [About Snug Packaging](${u("/about")}): who we are, how we work, example projects`,
    `- [How it works](${u("/how-it-works")}): quote, mockup, proof, production, delivery`,
    `- [FAQ](${u("/faq")}): common questions about ordering custom packaging`,
    `- [Shipping](${u("/shipping")}): delivery to the USA, UK, Australia and Europe`,
    `- [Refund policy](${u("/refund-policy")}): 7 days to report a problem after delivery`,
    `- [Contact](${u("/contact")}): offices, email, phone and WhatsApp`,
    `- [Get a quote](${u("/quote")}): free quote request form`,
    `- [Free 3D mockup](${u("/free-mockup")}): design a box in 3D in the browser`,
    "",
    "## Packaging",
    `- [All packaging styles](${u("/packaging")}): ${categories.length} box, bag and label styles`,
    ...featured.map((c) => `- [${c.name}](${u(`/packaging/${c.slug}`)}): ${c.intro}`),
    `- [Industries](${u("/industries")}): packaging by industry`,
    `- [Materials and finishes](${u("/materials-and-finishes")}): boards, print and finishes`,
    "",
    "## Guides",
    ...posts.map((p) => `- [${p.title}](${u(`/blog/${p.slug}`)}): ${p.description}`),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
