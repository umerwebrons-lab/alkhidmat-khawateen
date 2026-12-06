import { Link } from "react-router-dom";
import Reveal from "./Reveal.jsx";
import { postDate } from "../data/content.js";
import { postUrl } from "../lib/blog.js";

/** A blog post in a grid: photo, category, title, summary, date and reading time. The whole card is one link. */
export default function PostCard({ post, delay = 0, lead = false, headingLevel = 3 }) {
  const H = `h${headingLevel}`;
  return (
    <Reveal delay={delay} className={`news-card post-card ${lead ? "post-card--lead" : ""}`}>
      <div className="news-card__img post-card__img">
        {post.cover ? <img src={post.cover} alt={post.coverAlt || ""} loading="lazy" /> : <span className="post-card__noimg" aria-hidden="true" />}
      </div>
      <div className="news-card__body">
        {post.categoryName && <span className="tag">{post.categoryName}</span>}
        <H className="post-card__title">
          <Link to={postUrl(post.slug)} className="post-card__link">{post.title}</Link>
        </H>
        {post.excerpt && <p>{post.excerpt}</p>}
        <div className="news-card__meta">
          {post.date && <time dateTime={`${String(post.date).replace(" ", "T")}Z`}>{postDate(post.date)}</time>}
          {post.readMinutes ? <span> · {post.readMinutes} min read</span> : null}
        </div>
      </div>
    </Reveal>
  );
}
