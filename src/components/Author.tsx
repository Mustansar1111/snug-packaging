import Link from "next/link";
import { site } from "@/lib/site";

/** The author's portrait, as a round avatar. */
export function AuthorPhoto({ size = 72, eager = false }: { size?: number; eager?: boolean }) {
  const a = site.author;
  return (
    <picture className="author-avatar" style={{ width: size, height: size }}>
      <source type="image/webp" srcSet={`${a.photo.webpSm} 160w, ${a.photo.webp} 400w`} sizes={`${size}px`} />
      <img src={a.photo.jpg} alt={`${a.name}, ${a.role} at ${site.name}`} width={size} height={size} loading={eager ? "eager" : "lazy"} decoding="async" />
    </picture>
  );
}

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
    image: `${site.url}${a.photo.jpg}`,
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
      <AuthorPhoto />
      <div>
        <p className="eyebrow">About the author</p>
        <p className="author-name">
          <Link href={`/authors/${a.slug}`} rel="author">{a.name}</Link>, {a.role}
        </p>
        <p>{a.bio[0]}</p>
        <p className="author-links">
          <Link href={`/authors/${a.slug}`}>More guides by {a.name.split(" ")[0]} →</Link>
          {a.url && (
            <a href={a.url} target="_blank" rel="noopener">LinkedIn ↗</a>
          )}
        </p>
      </div>
    </aside>
  );
}
