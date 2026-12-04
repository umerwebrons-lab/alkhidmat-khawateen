import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { site } from "../data/content.js";

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "General enquiry",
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
            <Link to="/">Home</Link> / <span>Contact</span>
          </div>
          <h1>Contact Us</h1>
          <p>
            Questions about our programmes, a donation or volunteering? Write to
            us or call the helpline.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="contact-grid">
            <Reveal>
              <h2 style={{ fontSize: "1.7rem", marginBottom: 8 }}>Get in touch</h2>
              <p className="muted" style={{ marginBottom: 20 }}>
                Our team responds to every message. For urgent relief, call the
                helpline.
              </p>
              <ul className="info-list">
                <li>
                  <span className="ic">📞</span>
                  <div>
                    <b>Helpline</b>
                    <span>{site.phone} · Mon–Sat, 9am–6pm</span>
                  </div>
                </li>
                <li>
                  <span className="ic">✉️</span>
                  <div>
                    <b>Email</b>
                    <span>{site.email}</span>
                  </div>
                </li>
                <li>
                  <span className="ic">📍</span>
                  <div>
                    <b>Head Office</b>
                    <span>{site.address}</span>
                  </div>
                </li>
                <li>
                  <span className="ic">🤝</span>
                  <div>
                    <b>Volunteer</b>
                    <span><Link to="/volunteer" style={{ color: "var(--brand-700)", fontWeight: 600 }}>Sign up online</Link> or call the helpline</span>
                  </div>
                </li>
              </ul>
            </Reveal>

            <Reveal delay={1} className="panel">
              {sent ? (
                <div className="success">
                  <div className="success__ring">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <h2 style={{ fontSize: "1.5rem" }}>Message sent!</h2>
                  <p className="muted" style={{ marginTop: 8 }}>
                    Thank you, {form.name.split(" ")[0] || "friend"}. We'll get back
                    to you at {form.email || "your email"} shortly.
                  </p>
                  <button className="btn btn--primary mt-24" onClick={() => setSent(false)}>
                    Send another
                  </button>
                </div>
              ) : (
                <form onSubmit={submit}>
                  <h2 style={{ fontSize: "1.4rem", marginBottom: 18 }}>Send a message</h2>
                  <div className="form-grid form-grid--2">
                    <div>
                      <label className="label">Name</label>
                      <input className="field" required value={form.name} onChange={update("name")} />
                    </div>
                    <div>
                      <label className="label">Email</label>
                      <input className="field" type="email" required value={form.email} onChange={update("email")} />
                    </div>
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <label className="label">Subject</label>
                    <select className="field" value={form.subject} onChange={update("subject")}>
                      <option>General enquiry</option>
                      <option>Donation & Zakat</option>
                      <option>Volunteering</option>
                      <option>Partnership</option>
                      <option>Media & Press</option>
                    </select>
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <label className="label">Message</label>
                    <textarea
                      className="field"
                      rows={5}
                      required
                      value={form.message}
                      onChange={update("message")}
                      style={{ resize: "vertical" }}
                    />
                  </div>
                  <button className="btn btn--primary btn--block btn--lg mt-24" type="submit">
                    Send message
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
