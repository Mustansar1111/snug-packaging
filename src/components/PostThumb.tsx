import type { Post } from "@/data/posts";

/** Card image for a guide: its photo cover when it has one, otherwise its generated share card. */
export function PostThumb({ post }: { post: Post }) {
  if (post.image)
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="post-thumb" src={post.image.webpSm} alt={post.image.alt} width={836} height={470} loading="lazy" decoding="async" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="post-thumb" src={`/blog/${post.slug}/opengraph-image`} alt={`${post.title}: Snug Packaging guide`} width={1200} height={630} loading="lazy" decoding="async" />;
}
