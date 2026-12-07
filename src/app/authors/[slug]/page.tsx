import type { Metadata } from "next";
import Link from "next/link";
import { PostThumb } from "@/components/PostThumb";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/PageHero";
import { JsonLd, QuoteSection } from "@/components/sections";
import { AuthorPhoto, authorSchema } from "@/components/Author";
import { posts } from "@/data/posts";
import { og, site } from "@/lib/site";

export function generateStaticParams() {
  return [{ slug: site.author.slug }];
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/authors/[slug]">): Promise<Metadata> {
  if ((await params).slug !== site.author.slug) return { robots: { index: false } };
  const a = site.author;
  return {
    title: `${a.name}, ${a.role}`,
    description: `${a.name} is a ${a.role.toLowerCase()} at ${site.name} and writes our guides to ordering custom boxes, sizes, materials and finishes.`,
    alternates: { canonical: `/authors/${a.slug}` },
    openGraph: { ...og(`/authors/${a.slug}`, { defaultImage: true }), type: "profile" },
  };
}

const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function AuthorPage({ params }: PageProps<"/authors/[slug]">) {
  if ((await params).slug !== site.author.slug) notFound();
  const a = site.author;
  const written = posts.filter((p) => !p.author || p.author === a.name);
  return (
    <>
      <PageHero crumb={a.name} title={`${a.name}, ${a.role}`} />
      <section className="block band">
        <div className="wrap author-page">
          <AuthorPhoto size={160} eager />
          <div className="prose">
            {a.bio.map((t) => (
              <p key={t}>{t}</p>
            ))}
            {a.url && (
              <p>
                <a href={a.url} rel="me noopener" target="_blank">Connect with {a.name.split(" ")[0]} on LinkedIn</a>
              </p>
            )}
          </div>
        </div>
      </section>
      <section className="block band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="head">
            <div>
              <p className="eyebrow">Guides by {a.name}</p>
              <h2>{written.length} packaging guides.</h2>
            </div>
          </div>
          <ul className="posts">
            {written.map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`}>
                  <PostThumb post={p} />
                  <p className="post-meta">{p.tag} · <time dateTime={p.date}>{fmt(p.date)}</time> · {p.readMins} min read</p>
                  <h3>{p.title}</h3>
                  <p>{p.description}</p>
                  <span>Read the guide →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <QuoteSection />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          url: `${site.url}/authors/${a.slug}`,
          mainEntity: authorSchema(),
          hasPart: written.map((p) => ({ "@type": "Article", headline: p.title, url: `${site.url}/blog/${p.slug}`, datePublished: p.date })),
        }}
      />
    </>
  );
}
