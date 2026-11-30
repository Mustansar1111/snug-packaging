import type { Metadata } from "next";
import Link from "next/link";
import { CategoryGrid } from "@/components/CategoryCard";
import { HeroBoxes } from "@/components/HeroBoxes";
import { QuoteSection } from "@/components/sections";
import { categories } from "@/data/categories";
import { groups, materialCategories, materials, og } from "@/lib/site";

export const metadata: Metadata = {
  title: "Custom Packaging Boxes in Every Style",
  description: `Browse ${categories.length} custom packaging styles: mailer, rigid, cosmetic and food boxes, mylar bags, labels and more. Made to your size from 100 units.`,
  alternates: { canonical: "/packaging" },
  openGraph: og("/packaging", { defaultImage: true }),
};

export default function PackagingHub() {
  return (
    <>
      <section className="page-hero hub-hero band on-dark">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link> <span>/</span> <span>Packaging</span>
          </nav>
          <div>
            <h1>Custom packaging boxes in every style, made to your size.</h1>
            <p className="lede">
              {categories.length} styles of printed boxes, bags and labels. Pick by box style, by what you sell or by material, then get a free quote.
            </p>
          </div>
          <HeroBoxes />
        </div>
      </section>

      <section className="block band" style={{ paddingTop: 48 }}>
        <div className="wrap">
          <nav className="tabs" aria-label="Packaging groups">
            {groups.map((g) => (
              <a key={g.key} className="chip" href={`#${g.key}`}>
                {g.label}
              </a>
            ))}
            {materials.map((m) => (
              <a key={m.key} className="chip" href={`#${m.key}`}>
                {m.label}
              </a>
            ))}
          </nav>
          {groups.map((g) => (
            <div key={g.key} id={g.key} style={{ scrollMarginTop: 96 }}>
              <h2 className="group-title">{g.label}</h2>
              <p className="group-blurb">{g.blurb}</p>
              <CategoryGrid cats={categories.filter((c) => c.group === g.key)} />
            </div>
          ))}
          <h2 className="group-title" style={{ marginTop: 72 }}>Shop by material</h2>
          {materials.map((m) => (
            <div key={m.key} id={m.key} style={{ scrollMarginTop: 96 }}>
              <h3 className="group-title" style={{ fontSize: 26 }}>{m.label}</h3>
              <p className="group-blurb">{m.blurb}</p>
              <CategoryGrid cats={materialCategories(m.key)} />
            </div>
          ))}
        </div>
      </section>

      <QuoteSection title="Can't see your style? Ask us." />
    </>
  );
}
