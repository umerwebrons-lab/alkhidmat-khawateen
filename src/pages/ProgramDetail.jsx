import { Link, useParams } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import NotFound from "./NotFound.jsx";
import { programs, donateCauses } from "../data/content.js";
import { programPage, programPages } from "../data/programPages.js";

export default function ProgramDetail() {
  const { slug } = useParams();
  const page = programPage(slug);
  if (!page) return <NotFound />;
  const summary = programs.find((p) => p.slug === slug);
  const donate = `/donate?cause=${page.cause}`;
  const cause = donateCauses.find((c) => c.id === page.cause);
  const gifts = (cause?.options || []).map((o, n) => ({ o, n })).filter(({ o }) => o.label);

  return (
    <>
      <section className="page-hero">
        <img className="page-hero__photo" src={summary.photo} alt="" />
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <Link to="/programs">Our Work</Link> / <span>{summary.title}</span>
          </div>
          <h1>{page.title}</h1>
          <p>{summary.summary}</p>
          <div className="flex-wrap-gap mt-24">
            <Link to={donate} className="btn btn--light btn--lg">Donate to this programme</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container work">
          <img className="work__banner" src={page.banner} alt="" />
          <div className="work__intro">
            <div>
              {page.intro.map((text) => (
                <p className="lead" key={text}>{text}</p>
              ))}
              {page.quote && (
                <blockquote className="quote">
                  “{page.quote.text}”<cite>{page.quote.source}</cite>
                </blockquote>
              )}
            </div>
            <aside className="summary-card work__totals">
              <h2 className="summary-card__title">2023–25</h2>
              <div className="row"><span>Beneficiaries</span><b>{summary.beneficiaries}</b></div>
              <div className="row"><span>Expenditure</span><b>{summary.spend}</b></div>
              <Link to={donate} className="btn btn--light btn--block mt-16">Donate now</Link>
            </aside>
          </div>
        </div>
      </section>

      {gifts.length > 0 && (
        <section className="section gifts-section">
          <div className="container">
            <SectionHeading eyebrow="Ways to Give" title="What your gift *provides*" />
            <div className="gift-grid">
              {gifts.map(({ o, n }) => (
                <Link key={n} to={`/donate?cause=${cause.id}&option=${n}`} className="gift-card">
                  <span className="gift-card__amt"><small>PKR</small> {o.amount.toLocaleString()}</span>
                  <span className="gift-card__label">{o.label}</span>
                  <span className="gift-card__go">Give this →</span>
                </Link>
              ))}
              <Link to={donate} className="gift-card gift-card--any">
                <span className="gift-card__amt">Any amount</span>
                <span className="gift-card__label">Choose your own amount for {summary.title}</span>
                <span className="gift-card__go">Donate →</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      {page.stats && (
        <section className="section section--soft">
          <div className="container">
            <SectionHeading eyebrow="Programme Highlights" title="At a *glance*" />
            <ul className="facts">
              {page.stats.map(([value, label]) => (
                <li key={label}>
                  <b>{value}</b>
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container">
          <SectionHeading eyebrow="Our Work" title={page.servicesTitle} />
          <div className="news-grid">
            {page.services.map((s, i) => (
              <Reveal key={s.title} delay={i % 3} className="news-card">
                {s.image && (
                  <div className="news-card__img news-card__img--tall">
                    <img src={s.image} alt="" loading="lazy" />
                  </div>
                )}
                <div className="news-card__body">
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {page.appeal && (
        <section className="section section--soft">
          <div className="container feature">
            <img className="work__appeal" src={page.appeal.image} alt="" loading="lazy" />
            <div>
              <span className="eyebrow">Urgent Need</span>
              <h2 className="work__h2">{page.appeal.title}</h2>
              <p className="lead">{page.appeal.text}</p>
              <Link to={`/donate?cause=${page.appeal.cause}`} className="btn btn--primary btn--lg mt-24">Help these children</Link>
            </div>
          </div>
        </section>
      )}

      {page.story && (
        <section className="section">
          <div className="container">
            <Reveal className="story">
              <span className="eyebrow">A Story From the Field</span>
              <p>{page.story.text}</p>
              <b>{page.story.name}, {page.story.place}</b>
            </Reveal>
          </div>
        </section>
      )}

      <section className="section section--soft">
        <div className="container">
          <SectionHeading eyebrow="Gallery" title="From the *programme*" />
          <div className="shots">
            {page.gallery.map((g) => (
              <figure key={g.src}>
                <img src={g.src} alt={g.caption} loading="lazy" />
                <figcaption>{g.caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="cta-banner">
            <h2>Support {summary.title}</h2>
            <p>“{page.hadith.text}” ({page.hadith.source})</p>
            <div className="flex-wrap-gap">
              <Link to={donate} className="btn btn--light btn--lg">Donate now</Link>
              <Link to="/volunteer" className="btn btn--outline-light btn--lg">Become a volunteer</Link>
            </div>
          </Reveal>
          <nav className="work__more" aria-label="Other programmes">
            {programPages.filter((p) => p.slug !== slug).map((p) => (
              <Link key={p.slug} to={`/programs/${p.slug}`} className="btn btn--outline btn--sm">
                {programs.find((x) => x.slug === p.slug).title}
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </>
  );
}
