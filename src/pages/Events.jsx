import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { events } from "../data/content.js";

export default function Events() {
  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>Events</span>
          </div>
          <h1>Events</h1>
          <p>
            You are invited to witness hope in action. Join our donors and
            well-wishers at these gatherings.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ display: "grid", gap: "22px" }}>
          {events.map((e, i) => (
            <Reveal key={i} delay={i} className="event">
              <div className="event__img" style={{ backgroundImage: `url(${e.image})` }} />
              <div className="event__body">
                <span className="event__when">
                  {e.date} · {e.when}
                </span>
                <h3>{e.title}</h3>
                <p>{e.text}</p>
                <div className="event__loc">📍 {e.location}</div>
                <div className="flex-wrap-gap mt-16">
                  {e.date === "Upcoming" ? (
                    <>
                      <Link to="/contact" className="btn btn--outline">
                        RSVP
                      </Link>
                      <Link to="/donate" className="btn btn--primary">
                        Support
                      </Link>
                    </>
                  ) : (
                    <Link to="/gallery" className="btn btn--outline">
                      See photos
                    </Link>
                  )}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
