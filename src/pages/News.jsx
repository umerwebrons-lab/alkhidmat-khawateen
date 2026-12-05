import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { news } from "../data/content.js";

export default function News() {
  const cats = ["All", ...Array.from(new Set(news.map((n) => n.category)))];
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const list = news.filter(
    (n) => (cat === "All" || n.category === cat) && `${n.title} ${n.excerpt}`.toLowerCase().includes(q)
  );

  return (
    <>
      <section className="page-hero">
        <img className="page-hero__photo" src="/images/work/community-services/g2.jpg" alt="" />
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>News</span>
          </div>
          <h1>Latest News</h1>
          <p>Updates on relief, rehabilitation and the people behind the mission.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="sr-only">News stories</h2>
          <input
            type="search"
            className="field news-search"
            placeholder="Search news"
            aria-label="Search news"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="flex-wrap-gap" style={{ justifyContent: "center", marginBottom: 34 }}>
            {cats.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={cat === c}
                onClick={() => setCat(c)}
                className={`btn ${cat === c ? "btn--primary" : "btn--outline"}`}
                style={{ padding: "10px 22px" }}
              >
                {c}
              </button>
            ))}
          </div>

          <p className="muted center" role="status">{list.length ? "" : "No news matches your search."}</p>
          <div className="news-grid">
            {list.map((n, i) => (
              <Reveal key={n.title} delay={i % 3} className="news-card">
                <div className="news-card__img">
                  <img src={n.image} alt="" loading="lazy" />
                </div>
                <div className="news-card__body">
                  <span className="tag">{n.category}</span>
                  <h3>{n.title}</h3>
                  <p>{n.excerpt}</p>
                  <div className="news-card__meta">{n.date}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
