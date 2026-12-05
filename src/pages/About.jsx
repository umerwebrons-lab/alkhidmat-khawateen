import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import { values, timeline, reachStats, site } from "../data/content.js";

export default function About() {
  return (
    <>
      <section className="page-hero">
        <img className="page-hero__photo" src="/images/work/education/sdc.jpg" alt="" />
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>About</span>
          </div>
          <h1>About Alkhidmat Khawateen</h1>
          <p>{site.description}</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="feature">
            <Reveal className="feature__media" style={{ backgroundImage: "url(/images/photos/aghosh-college.jpg)" }} />
            <Reveal delay={1}>
              <span className="eyebrow">Who We Are</span>
              <h2 style={{ marginTop: 16, fontSize: "clamp(1.7rem,3.4vw,2.4rem)" }}>
                A women-led movement of <em>compassion</em>
              </h2>
              <p className="lead" style={{ marginTop: 14 }}>
                Alkhidmat Khawateen Trust Pakistan is an independent,
                non-governmental, non-profit charitable organisation, registered
                as an NGO since 2000. We provide relief to suffering humanity
                through education, healthcare and support services for deserving
                women across Pakistan and abroad — irrespective of religion,
                creed or political affiliation.
              </p>
              <ul className="feature__list">
                <li>
                  <span className="tick">✓</span>
                  <div>
                    <b>Financial assistance & rights</b>
                    <br />
                    <span className="muted">
                      We don't only give — we educate women about their rights and
                      stand with them.
                    </span>
                  </div>
                </li>
                <li>
                  <span className="tick">✓</span>
                  <div>
                    <b>Vocational training (SDCs)</b>
                    <br />
                    <span className="muted">
                      Our Skill Development Centers make women self-sufficient and
                      productive members of society.
                    </span>
                  </div>
                </li>
                <li>
                  <span className="tick">✓</span>
                  <div>
                    <b>Transparent & accountable</b>
                    <br />
                    <span className="muted">
                      Independent audits and published reporting keep every rupee
                      accountable.
                    </span>
                  </div>
                </li>
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section section--soft anchor" id="impact">
        <div className="container">
          <SectionHeading eyebrow="Our Reach" title="Measured impact, *real lives*" />
          <div className="reach">
            {reachStats.map((r, i) => (
              <Reveal key={i} delay={i % 3}>
                <Link to={r.to} className="reach__item">
                  <img className="reach__photo" src={r.photo} alt="" loading="lazy" />
                  <span className="reach__text">
                    <span className="reach__value">{r.value}</span>
                    <span className="reach__label">{r.label}</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section anchor" id="values">
        <div className="container">
          <SectionHeading eyebrow="What Guides Us" title="Our *values*" />
          <div className="card-grid value-grid">
            {values.map((v, i) => (
              <Reveal key={i} delay={i} className="value">
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <SectionHeading eyebrow="Our Journey" title="Twenty-five years of *service*" />
          <ul className="timeline">
            {timeline.map((t, i) => (
              <Reveal as="li" key={i} delay={i}>
                <b>{t.year}</b> — {t.text}
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="cta-banner">
            <h2>Stand with women who refuse to give up.</h2>
            <p>
              Your support funds education, healthcare and livelihoods for the
              families who need them most.
            </p>
            <div className="flex-wrap-gap">
              <Link to="/donate" className="btn btn--light btn--lg">
                Donate now
              </Link>
              <Link to="/programs" className="btn btn--outline-light btn--lg">
                See our programmes
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
