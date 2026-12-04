import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import SectionHeading from "../components/SectionHeading.jsx";

const benefits = [
  { title: "Learn new skills", text: "From first aid to field coordination, volunteering builds capabilities that last a lifetime." },
  { title: "Meet kindred souls", text: "Join a community of compassionate people who show up for strangers, again and again." },
  { title: "Flexible commitment", text: "Give what you can — a few hours a month or a full campaign. Every bit counts." },
  { title: "See real impact", text: "Work alongside the families you serve and watch your effort become their relief." },
];

const roles = [
  "Field & Relief Volunteer",
  "Skill Development Trainer",
  "Community Fundraiser",
  "Digital & Media Support",
  "Medical / Health Camp Helper",
  "Logistics & Coordination",
];

export default function Volunteer() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    interest: roles[0],
    message: "",
  });

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>Volunteer</span>
          </div>
          <h1>Become a Volunteer</h1>
          <p>
            Relief drives, clinic camps, training centres and fundraising. Tell
            us what you can give and we will find the right place for you.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Why Volunteer"
            title="Give your time, gain a purpose"
          />
          <div className="card-grid value-grid">
            {benefits.map((b, i) => (
              <Reveal key={i} delay={i} className="card">
                <h3>{b.title}</h3>
                <p>{b.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <SectionHeading eyebrow="Open Roles" title="Where you can help" />
          <div className="card-grid">
            {roles.map((r, i) => (
              <Reveal key={i} delay={i % 3} className="value">
                <h3>{r.replace(/^\s/, "")}</h3>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="contact-grid">
            <div>
              <SectionHeading
                left
                eyebrow="Join Us"
                title="Register your interest"
                text="Tell us a little about yourself and our volunteer coordinator will reach out within 48 hours."
              />
              <ul className="info-list" style={{ marginTop: 24 }}>
                <li>
                  <span className="ic">📞</span>
                  <div>
                    <b>Helpline</b>
                    <span>0800-77778 · Mon–Sat, 9am–6pm</span>
                  </div>
                </li>
                <li>
                  <span className="ic">✉️</span>
                  <div>
                    <b>Email</b>
                    <span>info@alkhidmatkhawateen.org</span>
                  </div>
                </li>
              </ul>
            </div>

            <Reveal className="panel">
              {sent ? (
                <div className="success">
                  <div className="success__ring">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <h2 style={{ fontSize: "1.5rem" }}>You're on the team!</h2>
                  <p className="muted" style={{ marginTop: 8 }}>
                    Thank you, {form.name.split(" ")[0] || "friend"}. We've received
                    your application and will be in touch soon.
                  </p>
                  <Link to="/" className="btn btn--primary mt-24">
                    Back to home
                  </Link>
                </div>
              ) : (
                <form onSubmit={submit}>
                  <h2 style={{ fontSize: "1.4rem", marginBottom: 18 }}>Volunteer form</h2>
                  <div className="form-grid form-grid--2">
                    <div>
                      <label className="label">Full name</label>
                      <input className="field" required value={form.name} onChange={update("name")} />
                    </div>
                    <div>
                      <label className="label">Phone</label>
                      <input className="field" required value={form.phone} onChange={update("phone")} />
                    </div>
                    <div>
                      <label className="label">Email</label>
                      <input className="field" type="email" required value={form.email} onChange={update("email")} />
                    </div>
                    <div>
                      <label className="label">City</label>
                      <input className="field" value={form.city} onChange={update("city")} />
                    </div>
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <label className="label">Area of interest</label>
                    <select className="field" value={form.interest} onChange={update("interest")}>
                      {roles.map((r) => (
                        <option key={r} value={r}>
                          {r.replace(/^\s/, "")}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <label className="label">Message (optional)</label>
                    <textarea
                      className="field"
                      rows={4}
                      value={form.message}
                      onChange={update("message")}
                      style={{ resize: "vertical" }}
                    />
                  </div>
                  <button className="btn btn--primary btn--block btn--lg mt-24" type="submit">
                    Submit application
                  </button>
                </form>
              )}
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
