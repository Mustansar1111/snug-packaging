import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getPost, posts } from "@/data/posts";
import { ogCard, ogSize } from "@/lib/ogCard";

/** Built once at deploy time (the site is a static export). */
export const dynamic = "force-static";

export const alt = "Packaging guide from Snug Packaging";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = getPost((await params).slug);
  // A post with its own photo shares a 1200x630 crop of it instead of the generated card.
  if (post?.image?.og) {
    const png = await readFile(join(process.cwd(), "public", post.image.og));
    return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
  }
  return ogCard({ kicker: "Packaging guide", title: post?.title ?? "Packaging guides", sub: "snugpackaging.com/blog" });
}
