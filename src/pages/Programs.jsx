import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { programs } from "../data/content.js";

export default function Programs() {
  return (
    <>
      <section className="section">
        <div className="container">
          <h2 className="sr-only">All programmes</h2>
          <div className="news-grid news-grid--center">
            {programs.map((p, i) => (
              <Reveal key={p.slug} delay={i % 3} className="news-card anchor" id={p.slug}>
                <Link to={`/programs/${p.slug}`} className="news-card__img news-card__img--tall news-card__img--poster" tabIndex={-1} aria-hidden="true">
                  <img src={p.poster || p.photo} alt="" loading="lazy" />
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
                    <Link to={`/donate?cause=${p.causeId || p.slug}`} className="btn btn--primary btn--sm">
                      Donate<span className="sr-only"> to {p.title}</span>
                    </Link>
                    <Link to={`/programs/${p.slug}`} className="btn btn--outline btn--sm">
                      Read more<span className="sr-only"> about {p.title}</span>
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
