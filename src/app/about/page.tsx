import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { JsonLd, QuoteSection } from "@/components/sections";
import { Offices } from "@/components/Offices";
import { Projects } from "@/components/proof";
import { initials } from "@/components/Author";
import { site, og } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Snug Packaging: Who Makes Your Boxes",
  description:
    "Snug Packaging is the global brand of OneClick Packaging. We make custom printed boxes, bags and labels from 100 units for brands in the USA, UK, Australia and Europe.",
  alternates: { canonical: "/about" },
  openGraph: og("/about"),
};

const facts = [
  { big: `${site.moq} units`, small: "is the minimum for most styles, so you can test a design before you commit to thousands." },
  { big: site.turnaround, small: "to make your order once you approve the proof." },
  { big: "Free", small: "3D mockup, design help and digital proof before you pay anything." },
  { big: "4 markets", small: "we deliver to: the USA, the UK, Australia and Europe." },
];

export default function AboutPage() {
  const a = site.author;
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "About Snug Packaging",
          url: `${site.url}/about`,
          about: {
            "@type": "Organization",
            name: site.name,
            url: site.url,
            email: site.email,
            telephone: site.phone,
            parentOrganization: { "@type": "Organization", name: "OneClick Packaging", url: "https://oneclickpackaging.com" },
          },
        }}
      />
      <PageHero
        crumb="About"
        title="We make boxes for brands that care how things arrive."
        lede="Snug Packaging is run by people who live and breathe packaging. We help you get custom printed boxes right the first time, even if it's your first order."
      />

      <section className="block band">
        <div className="wrap prose">
          <h2>Who we are</h2>
          <p>
            Snug is the global brand of <a href="https://oneclickpackaging.com" rel="noopener" target="_blank">OneClick Packaging</a>, a
            custom packaging company that has mostly made boxes for brands in the United States. Over time we kept hearing from shops in
            the UK, Australia and Europe who wanted the same thing: printed boxes in small runs, without a sales call and without a
            minimum of 5,000.
          </p>
          <p>
            So we started Snug. Same team, same production, but set up for buyers outside the US too. We take sizes in inches, centimetres
            or millimetres, and we ship to your door.
          </p>
          {/* TODO(owner): add the year OneClick Packaging started and, if you like, a rough number of orders made.
              Only add numbers you can stand behind, e.g. "We've been making custom packaging since 20XX." */}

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

          <h2>Where your boxes are made</h2>
          <p>
            Your packaging is printed, cut and glued in Pakistan, where our production is based, then shipped to you. Our offices in Bradford
            in the UK and Airmont, New York look after customers, quotes and artwork, so there&apos;s always someone to talk to.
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

      <QuoteSection />
    </>
  );
}
