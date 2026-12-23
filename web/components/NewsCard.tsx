import { formatDate } from "@/lib/dates";
import { NEWS_KINDS } from "@/lib/news";
import type { NewsPost } from "@/lib/types";

// One news post, with a badge that says how sure we are.
export default function NewsCard({ post, testName }: { post: NewsPost; testName?: string }) {
  const kind = NEWS_KINDS[post.kind];
  return (
    <article className={`card news-card news-${post.kind}`}>
      <p className="news-meta">
        <span className={`news-badge news-badge-${post.kind}`} title={kind.hint}>{kind.label}</span>
        <span className="muted small">{formatDate(post.published_at.slice(0, 10))}{testName ? ` · ${testName}` : ""}</span>
      </p>
      <h3>{post.title}</h3>
      {post.body && <p>{post.body}</p>}
      {post.source_url && <p className="small"><a href={post.source_url} target="_blank" rel="noopener noreferrer">Source</a></p>}
    </article>
  );
}
