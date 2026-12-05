import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import Icon from "../components/Icon.jsx";
import { events } from "../data/content.js";

// Dated events move to "Past" on their own once the day has gone by.
const isPast = (e) =>
  e.date === "Past" || (e.isoDate && new Date(`${e.isoDate}T23:59:59`) < new Date());

export default function Events() {
  const list = events
    .map((e) => ({ ...e, date: isPast(e) ? "Past" : "Upcoming" }))
    .sort((a, b) => (a.date === "Past") - (b.date === "Past"));

  return (
    <>
      <section className="page-hero">
        <img className="page-hero__photo" src="/images/work/community-services/g1.jpg" alt="" />
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>Events</span>
          </div>
          <h1>Events</h1>
          <p>
            Openings, drives and graduations. Come and meet the women and
            families your support reaches.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ display: "grid", gap: "22px" }}>
          <h2 className="sr-only">All events</h2>
          {list.map((e, i) => (
            <Reveal key={i} delay={i} className="event">
              <div className="event__img" style={{ backgroundImage: `url(${e.image})` }} />
              <div className="event__body">
                <span className="event__when">
                  {e.date} · {e.when}
                </span>
                <h3>{e.title}</h3>
                <p>{e.text}</p>
                <div className="event__loc"><Icon name="pin" size={16} /> {e.location}</div>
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
