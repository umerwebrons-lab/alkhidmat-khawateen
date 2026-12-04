import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { news } from "../data/content.js";

export default function News() {
  const cats = ["All", ...Array.from(new Set(news.map((n) => n.category)))];
  const [cat, setCat] = useState("All");
  const list = cat === "All" ? news : news.filter((n) => n.category === cat);

  return (
    <>
      <section className="page-hero">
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
          <div className="flex-wrap-gap" style={{ justifyContent: "center", marginBottom: 34 }}>
            {cats.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`btn ${cat === c ? "btn--primary" : "btn--outline"}`}
                style={{ padding: "10px 22px" }}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="news-grid">
            {list.map((n, i) => (
              <Reveal key={i} delay={i % 3} className="news-card">
                <div className="news-card__img">
                  <img src={n.image} alt="" />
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
