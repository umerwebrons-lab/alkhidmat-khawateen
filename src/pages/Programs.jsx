import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { programs } from "../data/content.js";

export default function Programs() {
  return (
    <>
      <section className="page-hero">
        <img className="page-hero__photo" src="/images/work/orphan-care/g3.jpg" alt="" />
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>Our Work</span>
          </div>
          <h1>Our Work</h1>
          <p>
            Seven core programmes that together answer the full arc of a woman's
            needs — from emergency relief to lasting independence.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="sr-only">All programmes</h2>
          <div className="news-grid">
            {programs.map((p, i) => (
              <Reveal key={p.slug} delay={i % 3} className="news-card anchor" id={p.slug}>
                <Link to={`/programs/${p.slug}`} className="news-card__img news-card__img--tall" tabIndex={-1} aria-hidden="true">
                  <img src={p.photo} alt="" loading="lazy" />
                </Link>
                <div className="news-card__body">
                  <h3>{p.title}</h3>
                  <p>{p.summary}</p>
                  <div className="card__meta mt-16">
                    <div>
                      <span className="n">{p.beneficiaries}</span>
                      <span className="l">Beneficiaries, 2023–25</span>
                    </div>
                    <div>
                      <span className="n">{p.spend}</span>
                      <span className="l">Spend</span>
                    </div>
                  </div>
                  <div className="offer__actions mt-16">
                    <Link to={`/programs/${p.slug}`} className="btn btn--outline btn--sm">
                      Read more<span className="sr-only"> about {p.title}</span>
                    </Link>
                    <Link to={`/donate?cause=${p.causeId || p.slug}`} className="btn btn--primary btn--sm">
                      Donate<span className="sr-only"> to {p.title}</span>
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
