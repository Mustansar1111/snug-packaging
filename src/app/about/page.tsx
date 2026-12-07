import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { Faq, JsonLd, QuoteSection } from "@/components/sections";
import { Offices } from "@/components/Offices";
import { Projects } from "@/components/proof";
import { initials } from "@/components/Author";
import { areaServed, site, og } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Us: Custom Packaging Since 2020",
  description:
    `Snug Packaging has made custom printed boxes since ${site.founded}, from ${site.moq} units, with offices in the USA and UK. Free 3D mockup and proof, shipped to the USA, UK, Australia and Europe.`,
  alternates: { canonical: "/about" },
  openGraph: og("/about"),
};

const facts = [
  { big: `${site.moq} units`, small: "is the minimum for most styles, so you can test a design before you commit to thousands." },
  { big: site.turnaround, small: "to make your order once you approve the proof." },
  { big: `Since ${site.founded}`, small: "making custom boxes, bags and labels for growing brands." },
  { big: "4 markets", small: "we deliver to: the USA, the UK, Australia and Europe." },
];

const sameAs = [...new Set([site.social.instagram, site.social.facebook, ...site.profiles].filter(Boolean))];

/** One-paragraph answer to "what is Snug Packaging?", used on the page, in schema and in llms.txt wording. */
const summary = `Snug Packaging is a custom packaging company with offices in the USA and the UK. Since ${site.founded} it has made printed boxes, bags and labels for brands in the USA, UK, Australia and Europe, from ${site.moq} units, with a free 3D mockup and proof before you pay.`;

/** Short, standalone statements that answer engines can quote as they are. */
const glance = [
  ["Founded", `${site.founded}`],
  ["Offices", "Bradford, UK and Airmont, New York, USA"],
  ["Ships to", "USA, UK, Australia and Europe"],
  ["Minimum order", `${site.moq} units for most styles`],
  ["Production time", `${site.turnaround} after proof approval`],
  ["Before you pay", "Free 3D mockup, design help and digital proof"],
  ["Pricing", `Quote only, by email ${site.quoteReply}, ${site.quoteReplyDays}`],
  ["Contact", `${site.email} · ${site.phone} (call or WhatsApp)`],
];

const faqs = [
  { q: "What is Snug Packaging?", a: summary },
  { q: "Where is Snug Packaging based?", a: "We have two offices: 91 Grantham Road, Bradford BD7 1RN in the United Kingdom, and 178 NY-59 Ste 301, Airmont, NY 10952 in the United States." },
  { q: "How long has Snug Packaging been in business?", a: `We've been making custom packaging since ${site.founded}.` },
  { q: "Which countries do you ship to?", a: "We ship custom packaging to the USA, the UK, Australia and most of Europe. See [shipping](/shipping) for details." },
  { q: "Can small businesses order from Snug?", a: `Yes. Most styles start at ${site.moq} units, and a first order of ${site.moq} gets the same free mockup, design help and proof as a large one. See [small business packaging](/small-business-packaging).` },
  { q: "Why don't you show prices?", a: "Every box is made to your size, board, print and finish, so a fixed price list would be wrong for most orders. [Send a quote request](/quote) and we reply by email with prices for a few quantities." },
];

export default function AboutPage() {
  const a = site.author;
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "AboutPage",
              "@id": `${site.url}/about#page`,
              url: `${site.url}/about`,
              name: "About Snug Packaging",
              description: summary,
              inLanguage: "en",
              isPartOf: { "@id": `${site.url}/#website` },
              about: { "@id": `${site.url}/#org` },
              mainEntity: { "@id": `${site.url}/#org` },
              dateModified: "2026-12-07",
            },
            {
              "@type": "Organization",
              "@id": `${site.url}/#org`,
              name: site.name,
              url: site.url,
              foundingDate: site.founded,
              description: summary,
              email: site.email,
              telephone: site.phone,
              areaServed,
              knowsAbout: ["Custom printed boxes", "Mailer boxes", "Rigid boxes", "Folding cartons", "Custom packaging design", "Packaging finishes"],
              ...(sameAs.length ? { sameAs } : {}),
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: site.url },
                { "@type": "ListItem", position: 2, name: "About", item: `${site.url}/about` },
              ],
            },
          ],
        }}
      />
      <PageHero
        crumb="About"
        title="We make boxes for brands that care how things arrive."
        lede="Snug Packaging makes custom printed boxes for brands of every size. We help you get your packaging right the first time, even if it's your first order."
      />

      <section className="block band">
        <div className="wrap prose">
          <h2>Snug Packaging at a glance</h2>
          <p>{summary}</p>
          <dl className="glance">
            {glance.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          <h2>Who we are</h2>
          <p>
            We&apos;ve been making custom packaging since {site.founded}. Over the years, small shops kept telling us the same thing: they wanted printed boxes in small runs, without a sales call and without
            a minimum of 5,000.
          </p>
          <p>
            So that&apos;s what we do. You can order from {site.moq} units, send sizes in inches, centimetres or millimetres, and we ship to
            your door.
          </p>

          <h2>How we work</h2>
          <p>
            Most people who come to us have a product and a logo, and not much else. That&apos;s fine. Tell us what you&apos;re packing
            and roughly how many, and we&apos;ll suggest a box style, a board and a finish that suits the product and the budget. If
            you&apos;re not sure about sizes, send the product measurements and we&apos;ll work out the box around it.
          </p>
          <p>
            Before anything is printed, you get a free <Link href="/free-mockup">3D mockup</Link> and a flat digital proof. You can ask
            for changes as many times as you need. We only start production once you&apos;ve said yes to the proof, and production
            takes {site.turnaround} after that.
          </p>
          <p>
            We don&apos;t show prices on the site because every box is made to your size, board and print. Instead, you{" "}
            <Link href="/quote">send a quick quote request</Link> and we reply by email {site.quoteReply}, {site.quoteReplyDays}, with
            a price for a couple of quantities so you can compare.
          </p>

          <h2>Where to find us</h2>
          <p>
            We have offices in Bradford in the UK and Airmont, New York in the USA. That&apos;s where quotes, artwork checks and customer
            questions are handled, so there&apos;s always someone to talk to on both sides of the Atlantic.
          </p>

          <h2>What we care about</h2>
          <ul>
            <li>
              <b>Small brands are welcome.</b> A first order of 100 boxes gets the same attention as a big one. Plenty of brands start
              small and grow with us.
            </li>
            <li>
              <b>Straight answers.</b> If a finish won&apos;t look good on your board, or a cheaper option would do the job just as well,
              we&apos;ll tell you.
            </li>
            <li>
              <b>No surprises.</b> You see the box before it&apos;s made, the price is agreed before you pay, and if something arrives
              wrong our <Link href="/refund-policy">refund policy</Link> is short and fair.
            </li>
          </ul>
        </div>
      </section>

      <section className="block band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ul className="about-facts" data-reveal-group>
            {facts.map((f) => (
              <li key={f.big}>
                <b>{f.big}</b>
                <span>{f.small}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="block band" style={{ paddingTop: 0 }}>
        <div className="wrap author-page">
          <span className="author-avatar author-avatar-lg" aria-hidden="true">{initials(a.name)}</span>
          <div className="prose">
            <p className="eyebrow">Who you&apos;ll talk to</p>
            <h2 style={{ marginTop: 0 }}>
              {a.name}, {a.role}
            </h2>
            <p>
              When you ask for a quote, you&apos;ll usually hear from {a.name}. He looks after box styles, sizes, board and finishes, checks
              your artwork, and keeps you posted from the first email to delivery. He also writes our{" "}
              <Link href="/blog">packaging guides</Link>.
            </p>
            <p>
              <Link href={`/authors/${a.slug}`}>More about {a.name} →</Link>
            </p>
          </div>
        </div>
      </section>

      <Projects />

      <section className="block band">
        <div className="wrap">
          <div className="head">
            <div>
              <p className="eyebrow">Find us</p>
              <h2>Say hello.</h2>
            </div>
            <p>Email, call or WhatsApp us. A real person reads every message.</p>
          </div>
          <Offices variant="cards" />
        </div>
      </section>

      <Faq items={faqs} title="About Snug, in short." />

      <QuoteSection />
    </>
  );
}
