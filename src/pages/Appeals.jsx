import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import { appeals } from "../data/content.js";

export default function Appeals() {
  return (
    <>
      <section className="page-hero">
        <img className="page-hero__photo" src="/images/work/disaster-management/relief.jpg" alt="" />
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>Appeals</span>
          </div>
          <h1>Urgent Appeals</h1>
          <p>
            Campaigns where a gift made today reaches women and children this
            week.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Answer the Call"
            title="Where help is needed *now*"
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
                    <span>
                      <b>{a.raised}%</b> funded
                    </span>
                    <span>{a.goal - a.raised}% to go</span>
                  </div>
                  <Link to={`/donate?cause=${a.causeId || a.slug}`} className="btn btn--primary btn--block mt-16">
                    Donate to this appeal
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <Reveal className="cta-banner">
            <h2>Can't decide? Give where most needed.</h2>
            <p>
              Your unrestricted gift lets us respond fastest to whoever needs it
              most.
            </p>
            <Link to="/donate?cause=general" className="btn btn--light btn--lg">
              Donate flexibly
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
