import Link from "next/link";
import { site } from "@/lib/site";

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

/** schema.org Person for the guides' author, shared by the posts and the author page through its @id. */
export function authorSchema() {
  const a = site.author;
  return {
    "@type": "Person",
    "@id": `${site.url}/authors/${a.slug}#person`,
    name: a.name,
    jobTitle: a.role,
    description: a.bio[0],
    url: `${site.url}/authors/${a.slug}`,
    ...(a.url ? { sameAs: [a.url] } : {}),
    knowsAbout: ["Custom packaging", "Mailer boxes", "Folding cartons", "Rigid boxes", "Packaging print finishes", "Dielines"],
    worksFor: { "@id": `${site.url}/#org` },
  };
}

/** "About the author" card shown at the end of each guide. */
export function AuthorBox() {
  const a = site.author;
  return (
    <aside className="author-box" aria-label="About the author">
      <span className="author-avatar" aria-hidden="true">{initials(a.name)}</span>
      <div>
        <p className="eyebrow">About the author</p>
        <p className="author-name">
          <Link href={`/authors/${a.slug}`} rel="author">{a.name}</Link>, {a.role}
        </p>
        <p>{a.bio[0]}</p>
        <Link className="author-more" href={`/authors/${a.slug}`}>More guides by {a.name} →</Link>
      </div>
    </aside>
  );
}

export { initials };
