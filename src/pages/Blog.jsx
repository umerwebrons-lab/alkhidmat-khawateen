// "Latest Activity": every published blog post, newest first, with category filters and search.
// The category and search live in the address (?category=relief&q=water) so a filtered list can be shared.
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PostCard from "../components/PostCard.jsx";
import { posts, postCategories } from "../data/content.js";

const PAGE = 9;

export default function Blog() {
  const [params, setParams] = useSearchParams();
  const cat = params.get("category") || "";
  const q = (params.get("q") || "").trim().toLowerCase();
  const [shown, setShown] = useState(PAGE);

  const set = (key, value) => {
    // Start from the address as it is now: `params` can still be from before a chip that was just tapped
    // (opened from disk the app uses HashRouter, so the query is inside the hash)
    const live = typeof window === "undefined" ? null
      : window.location.protocol === "file:" ? (window.location.hash.split("?")[1] || "") : window.location.search;
    const next = new URLSearchParams(live ?? params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: key === "q" });
    setShown(PAGE);
  };

  // Only categories that have stories get a filter button
  const cats = postCategories.filter((c) => posts.some((p) => p.category === c.slug));
  const current = postCategories.find((c) => c.slug === cat);

  const list = useMemo(
    () =>
      posts.filter(
        (p) =>
          (!cat || p.category === cat) &&
          (!q || `${p.title} ${p.excerpt} ${p.categoryName} ${(p.tags || []).join(" ")}`.toLowerCase().includes(q))
      ),
    [cat, q]
  );
  // The lead story: the newest one marked "featured", otherwise the newest (only on the unfiltered first view)
  const lead = !cat && !q ? list.find((p) => p.featured) || list[0] : null;
  const rest = lead ? list.filter((p) => p !== lead) : list;

  return (
    <section className="section blog">
      <div className="container">
        <h2 className="sr-only">Stories</h2>
        <div className="blog__tools">
          <div className="blog__cats" role="group" aria-label="Filter by category">
            <button type="button" className={`blog__cat ${!cat ? "is-on" : ""}`} aria-pressed={!cat} onClick={() => set("category", "")}>
              All <small>{posts.length}</small>
            </button>
            {cats.map((c) => {
              const n = posts.filter((p) => p.category === c.slug).length;
              return (
                <button key={c.slug} type="button" className={`blog__cat ${cat === c.slug ? "is-on" : ""}`} aria-pressed={cat === c.slug} onClick={() => set("category", cat === c.slug ? "" : c.slug)}>
                  {c.name} <small>{n}</small>
                </button>
              );
            })}
          </div>
          <label className="blog__search">
            <span className="sr-only">Search stories</span>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 5 5" />
            </svg>
            <input type="search" placeholder="Search stories" value={params.get("q") || ""} onChange={(e) => set("q", e.target.value)} />
          </label>
        </div>

        {current?.description && <p className="blog__catnote">{current.description}</p>}
        <p className="sr-only" role="status">{list.length} {list.length === 1 ? "story" : "stories"}</p>

        {!list.length && (
          <div className="blog__empty">
            <p>{posts.length ? "No stories match your search." : "There are no stories yet. Please check back soon."}</p>
            {(cat || q) && <button type="button" className="btn btn--outline" onClick={() => { setParams(new URLSearchParams(), { replace: true }); setShown(PAGE); }}>Show all stories</button>}
          </div>
        )}

        {lead && (
          <div className="blog__lead">
            <PostCard post={lead} lead headingLevel={3} />
          </div>
        )}

        <div className="news-grid">
          {rest.slice(0, shown).map((p, i) => <PostCard key={p.slug} post={p} delay={i % 3} />)}
        </div>

        {rest.length > shown && (
          <div className="center mt-32">
            <button type="button" className="btn btn--outline btn--lg" onClick={() => setShown((n) => n + PAGE)}>
              Show more stories ({rest.length - shown} more)
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
