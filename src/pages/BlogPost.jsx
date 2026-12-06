// One blog post at /latest-activity/<slug>, and the CMS preview of a post being written (/__preview/post).
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import PostCard from "../components/PostCard.jsx";
import NotFound from "./NotFound.jsx";
import { postDate, posts } from "../data/content.js";
import { BLOG_PATH, fetchPost, postHtml, postUrl, relatedPosts } from "../lib/blog.js";
import { isExternal } from "../lib/links.js";
import { inPreviewFrame } from "../lib/siteContent.js";

const SUFFIX = " — Alkhidmat Khawateen";

/** Title and description for search engines and link previews while the post is open. */
function usePostSeo(post) {
  useEffect(() => {
    if (!post) return undefined;
    document.title = (post.seo?.title || post.title) + SUFFIX;
    const meta = document.querySelector('meta[name="description"]');
    const before = meta?.getAttribute("content");
    const text = post.seo?.description || post.excerpt;
    if (meta && text) meta.setAttribute("content", text);
    return () => {
      if (meta && before != null) meta.setAttribute("content", before);
    };
  }, [post]);
}

function PostBody({ html }) {
  const navigate = useNavigate();
  // Links to other pages of the site stay in the app
  const onClick = (e) => {
    const a = e.target.closest?.("a[href]");
    const href = a?.getAttribute("href") || "";
    if (a && href.startsWith("/") && !href.startsWith("//") && !isExternal(href) && a.target !== "_blank") {
      e.preventDefault();
      navigate(href);
    }
  };
  return <div className="prose post__body" onClick={onClick} dangerouslySetInnerHTML={{ __html: postHtml(html) }} />;
}

function Share({ post }) {
  const [copied, setCopied] = useState(false);
  if (typeof window === "undefined") return null;
  const url = window.location.href.split("#")[0];
  const text = encodeURIComponent(post.title);
  const u = encodeURIComponent(url);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  };
  return (
    <div className="post__share">
      <span>Share this story</span>
      <a href={`https://wa.me/?text=${text}%20${u}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} target="_blank" rel="noopener noreferrer">Facebook</a>
      <a href={`https://x.com/intent/post?text=${text}&url=${u}`} target="_blank" rel="noopener noreferrer">X</a>
      <button type="button" onClick={copy}>{copied ? "Link copied" : "Copy link"}</button>
    </div>
  );
}

/** The article itself (also drawn in the CMS preview). */
export function PostView({ post, preview = false }) {
  const related = preview ? [] : relatedPosts(post);
  return (
    <article className="post">
      <header className="page-hero post__hero">
        {post.cover && <img className="page-hero__photo" src={post.cover} alt="" />}
        <div className="container page-hero__inner post__head">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <Link to={BLOG_PATH}>Latest Activity</Link>
            {post.categoryName && <> / <Link to={`${BLOG_PATH}?category=${post.category}`}>{post.categoryName}</Link></>}
          </div>
          {post.categoryName && <span className="post__cat">{post.categoryName}</span>}
          <h1>{post.title || "Untitled post"}</h1>
          <p className="post__meta">
            {post.date ? <time dateTime={`${String(post.date).replace(" ", "T")}Z`}>{postDate(post.date)}</time> : <span>Not published yet</span>}
            {post.author && <span>By {post.author}</span>}
            {post.readMinutes ? <span>{post.readMinutes} min read</span> : null}
          </p>
        </div>
      </header>

      <div className="section post__section">
        <div className="container post__wrap">
          {post.cover && (
            <figure className="post__cover">
              <img src={post.cover} alt={post.coverAlt || ""} />
            </figure>
          )}
          {post.partial && <p className="post__note">The full story could not be loaded. Please check your connection and reload the page.</p>}
          <PostBody html={post.body || ""} />
          {post.tags?.length > 0 && (
            <ul className="post__tags" aria-label="Tags">
              {post.tags.map((t) => (
                <li key={t}><Link to={`${BLOG_PATH}?q=${encodeURIComponent(t)}`}>#{t}</Link></li>
              ))}
            </ul>
          )}
          {!preview && <Share post={post} />}
          {!preview && (post.newer || post.older) && (
            <nav className="post__nav" aria-label="More stories">
              {post.older ? (
                <Link to={postUrl(post.older.slug)} className="post__navlink"><small>← Older story</small><b>{post.older.title}</b></Link>
              ) : <span />}
              {post.newer && (
                <Link to={postUrl(post.newer.slug)} className="post__navlink is-next"><small>Newer story →</small><b>{post.newer.title}</b></Link>
              )}
            </nav>
          )}
          <aside className="post__cta">
            <h2>Stand with these families</h2>
            <p>Your gift reaches women and children who need it most.</p>
            <Link to="/donate" className="btn btn--primary btn--lg">Donate now</Link>
          </aside>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section section--soft">
          <div className="container">
            <h2 className="post__related-title">More from Latest Activity</h2>
            <div className="news-grid">
              {related.map((p, i) => <PostCard key={p.slug} post={p} delay={i} />)}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}

/** Newer/older links for posts read from the list (samples, or when the server did not send them). */
function withNeighbours(post) {
  if (post.newer !== undefined || post.older !== undefined) return post;
  const i = posts.findIndex((p) => p.slug === post.slug);
  if (i < 0) return post;
  const link = (p) => (p ? { slug: p.slug, title: p.title } : null);
  return { ...post, newer: link(posts[i - 1]), older: link(posts[i + 1]) };
}

export default function BlogPost() {
  const { slug } = useParams();
  const summary = posts.find((p) => p.slug === slug);
  // Samples carry their text; real posts start from the list entry so the header shows at once
  const [state, setState] = useState(() => (summary?.sample ? { post: withNeighbours(summary) } : { loading: true }));

  useEffect(() => {
    let off = false;
    if (summary?.sample) {
      setState({ post: withNeighbours(summary) });
      return undefined;
    }
    setState({ loading: true });
    fetchPost(slug)
      .then((p) => !off && setState(p ? { post: withNeighbours(p) } : { missing: true }))
      .catch(() => !off && setState({ error: true }));
    return () => {
      off = true;
    };
  }, [slug, summary]);

  usePostSeo(state.post);

  if (state.missing) return <NotFound />;
  if (state.error) {
    return (
      <section className="section">
        <div className="container center">
          <h1 className="sr-only">Story</h1>
          <p className="muted">This story could not be loaded. Please check your connection and try again.</p>
          <Link to={BLOG_PATH} className="btn btn--outline mt-24">All stories</Link>
        </div>
      </section>
    );
  }
  if (state.loading) {
    return summary ? <PostView post={{ ...summary, body: "" }} /> : (
      <section className="section">
        <div className="container center muted" role="status">
          <h1 className="sr-only">Story</h1>
          Loading the story…
        </div>
      </section>
    );
  }
  return <PostView post={state.post} />;
}

// --- CMS preview: the post editor sends the post as it is being written ---------------------------------
let lastPost = null;

export function PostPreview() {
  const [post, setPost] = useState(lastPost);
  const framed = inPreviewFrame();
  useEffect(() => {
    if (!framed) return undefined;
    const origin = window.location.origin;
    const onMessage = (e) => {
      if (e.origin !== origin || e.source !== window.parent) return;
      if (e.data?.type === "akt:post") {
        lastPost = e.data.post;
        setPost(e.data.post);
      }
    };
    // Header and footer links would leave the preview
    const stay = (e) => e.target.closest?.("a[href]") && e.preventDefault();
    window.addEventListener("message", onMessage);
    document.addEventListener("click", stay, true);
    window.parent.postMessage({ type: "akt:post-ready" }, origin);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("click", stay, true);
    };
  }, [framed]);
  if (!framed) return <NotFound />;
  if (!post) return <section className="section"><div className="container center muted"><h1 className="sr-only">Preview</h1>Loading the preview…</div></section>;
  return <PostView post={post} preview />;
}
