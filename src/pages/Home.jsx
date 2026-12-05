import { useState } from "react";
import { Link } from "react-router-dom";
import Hero from "../components/Hero.jsx";
import Ticker from "../components/Ticker.jsx";
import ProgramExplorer from "../components/ProgramExplorer.jsx";
import PhotoGrid from "../components/PhotoGrid.jsx";
import Tilt from "../components/Tilt.jsx";
import Reveal from "../components/Reveal.jsx";
import CountUp from "../components/CountUp.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import {
  impactStrip,
  moments,
  reachStats,
  featuredCauses,
  appeals,
  getInvolved,
  news,
} from "../data/content.js";

export default function Home() {
  const [replays, setReplays] = useState({});
  const replay = (i) => setReplays((r) => ({ ...r, [i]: (r[i] || 0) + 1 }));

  return (
    <>
      <Hero />
      <Ticker />

      {/* Impact strip */}
      <section className="section--deep" style={{ paddingBlock: "clamp(40px,6vw,64px)" }}>
        <div className="container">
          <div className="stat-grid">
            {impactStrip.map((s, i) => (
              <Reveal key={i} delay={i % 4}>
                <Tilt
                  className="stat stat--glass"
                  max={10}
                  onClick={() => replay(i)}
                  role="button"
                  tabIndex={0}
                  title="Replay counter"
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && replay(i)}
                >
                  <span className="stat__refresh" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
                      <path d="M20 5v6h-6" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <div className="stat__value">
                    <CountUp
                      key={replays[i] || 0}
                      value={s.value}
                      prefix={s.prefix || ""}
                      suffix={s.suffix || ""}
                      decimals={s.value % 1 !== 0 ? 1 : 0}
                    />
                  </div>
                  <div className="stat__label">{s.label}</div>
                </Tilt>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* What we do */}
      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="What We Do"
            title="Relief, care and dignity for *women and families*"
            text="For over two decades we have stood with Pakistan's most vulnerable — through disaster, illness, poverty and loss."
          />
          <ProgramExplorer />
          <div className="center mt-32">
            <Link to="/programs" className="btn btn--outline btn--lg">
              Explore all programmes →
            </Link>
          </div>
        </div>
      </section>

      {/* By the numbers */}
      <section className="section section--soft">
        <div className="container">
          <SectionHeading
            eyebrow="Our Reach"
            title="Measured impact, *real lives*"
            text="Numbers drawn from our published programme reporting — every figure is a person we served."
          />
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

      {/* Featured causes */}
      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Featured Causes"
            title="Give in the way that *moves you*"
            text="From obligatory Zakat to voluntary Sadaqah and interest-free loans — choose the path of giving that fits you."
          />
          <p className="center zakat-cta">
            <Link className="btn btn--outline" to="/zakat">Calculate your Zakat →</Link>
          </p>
          <div className="cause-grid">
            {featuredCauses.map((c, i) => (
              <Reveal key={c.slug} delay={i} className="cause">
                <div className="cause__img" style={{ backgroundImage: `url(${c.image})` }} />
                <div className="cause__overlay" />
                <div className="cause__body">
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                  <Link to={c.to} className="btn btn--light">
                    Donate now →
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Appeals */}
      <section className="section section--soft">
        <div className="container">
          <SectionHeading
            eyebrow="Urgent Appeals"
            title="Answer *the call*"
            text="Time-critical campaigns where your support changes outcomes immediately."
          />
          <div className="appeal-grid">
            {appeals.map((a, i) => (
              <Reveal key={a.slug} delay={i} className="appeal">
                <div className="appeal__img" style={{ backgroundImage: `url(${a.image})` }} />
                <div className="appeal__body">
                  <h3>{a.title}</h3>
                  <p>{a.text}</p>
                  <div className="bar">
                    <div className="bar__fill" style={{ width: `${a.raised}%` }} />
                  </div>
                  <div className="appeal__nums">
                    <span><b>{a.raised}%</b> funded</span>
                    <span>{a.goal - a.raised}% to go</span>
                  </div>
                  <Link to={`/donate?cause=${a.causeId || a.slug}`} className="btn btn--primary btn--block mt-16">
                    Donate now
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Get involved */}
      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Get Involved"
            title="Three ways to *stand with us*"
            text="However you can help, there is a place for you in this work."
          />
          <div className="card-grid">
            {getInvolved.map((g, i) => (
              <Reveal key={i} delay={i % 3}>
                <Tilt className="card card--photo" max={7}>
                <div className="card__photo"><img src={g.image} alt="" loading="lazy" /></div>
                <h3>{g.title}</h3>
                <p>{g.text}</p>
                <Link to={g.cta.to} className="btn btn--ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>
                  {g.cta.label} →
                </Link>
                </Tilt>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Photo wall */}
      <section className="section section--deep">
        <div className="container">
          <SectionHeading
            eyebrow="Moments"
            title="See your support *at work*"
            text="Tap any photograph to look closer."
          />
          <PhotoGrid photos={moments} className="gallery-grid moments" />
          <div className="center mt-32">
            <Link to="/gallery" className="btn btn--outline-light btn--lg">Open the gallery →</Link>
          </div>
        </div>
      </section>

      {/* Latest news */}
      <section className="section section--soft">
        <div className="container">
          <SectionHeading
            eyebrow="Latest News"
            title="Stories from *the field*"
            text="Updates on relief, rehabilitation and the people behind the mission."
          />
          <div className="news-grid">
            {news.slice(0, 3).map((n, i) => (
              <Reveal key={i} delay={i} className="news-card">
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
          <div className="center mt-32">
            <Link to="/news" className="btn btn--outline btn--lg">
              Read all news →
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section">
        <div className="container">
          <Reveal className="cta-banner cta-banner--photo">
            <img className="cta-banner__photo" src="/images/work/orphan-care/g4.jpg" alt="" loading="lazy" />
            <h2>Your generosity is someone's <em>lifeline.</em></h2>
            <p>
              Every gift — small or large — reaches a woman or child who needs it
              most. Give today and watch your impact grow.
            </p>
            <div className="flex-wrap-gap">
              <Link to="/donate" className="btn btn--light btn--lg">
                Donate now
              </Link>
              <Link to="/volunteer" className="btn btn--outline-light btn--lg">
                Become a volunteer
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
