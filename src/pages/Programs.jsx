import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import Tilt from "../components/Tilt.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import { programs } from "../data/content.js";

export default function Programs() {
  const { hash } = useLocation();

  // Mega-menu links arrive as /programs#slug — glide to the card.
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => {
      document.querySelector(hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 250);
    return () => clearTimeout(t);
  }, [hash]);

  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>Programs</span>
          </div>
          <h1>Our Programmes</h1>
          <p>
            Seven core programmes that together answer the full arc of a woman's
            needs — from emergency relief to lasting independence.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="card-grid">
            {programs.map((p, i) => (
              <Reveal key={p.slug} delay={i % 3}>
                <Tilt className="card" max={7} id={p.slug}>
                <div className="card__icon">
                  <img src={p.icon} alt="" />
                </div>
                <h3>{p.title}</h3>
                <p>{p.description}</p>
                <div className="card__meta">
                  <div>
                    <span className="n">{p.beneficiaries}</span>
                    <span className="l">Beneficiaries</span>
                  </div>
                  <div>
                    <span className="n">{p.spend}</span>
                    <span className="l">Spend</span>
                  </div>
                </div>
                <Link
                  to={`/donate?cause=${p.causeId || p.slug}`}
                  className="btn btn--ghost"
                  style={{ alignSelf: "flex-start", paddingLeft: 0, marginTop: 18 }}
                >
                  Support this →
                </Link>
                </Tilt>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <Reveal className="cta-banner">
            <h2>Every programme runs on generosity like yours.</h2>
            <p>
              Choose a cause and give in seconds — one gift can set a whole
              family on a new path.
            </p>
            <Link to="/donate" className="btn btn--light btn--lg">
              Start donating
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
