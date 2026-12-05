import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { site } from "../data/content.js";
import Faq from "../components/Faq.jsx";
import MailReady from "../components/MailReady.jsx";
import FormSent from "../components/FormSent.jsx";
import { useAntiSpam } from "../components/AntiSpam.jsx";
import { useAuth } from "../lib/auth.jsx";
import { post } from "../lib/api.js";
import SectionHeading from "../components/SectionHeading.jsx";
import Icon from "../components/Icon.jsx";

export default function Contact() {
  const [sent, setSent] = useState(false); // false | "mail" (hand-off to email app) | "api" (saved)
  const { status } = useAuth();
  const spam = useAntiSpam();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "General enquiry",
    message: "",
  });
  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (status !== "ready") return setSent("mail");
    if (!spam.ready) return setError("Please complete the security check.");
    setBusy(true);
    setError("");
    try {
      await post("forms/contact.php", { ...form, ...spam.payload() });
      setSent("api");
    } catch (err) {
      if (err.offline) return setSent("mail");
      setError(err.message);
      spam.reset();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="page-hero">
        <img className="page-hero__photo" src="/images/work/health-services/g4.jpg" alt="" />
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
                  <span className="ic"><Icon name="phone" /></span>
                  <div>
                    <b>Helpline</b>
                    <span><a href={`tel:${site.phone.replace(/\D/g, "")}`}>{site.phone}</a> · Mon–Sat, 9am–6pm</span>
                  </div>
                </li>
                <li>
                  <span className="ic"><Icon name="mail" /></span>
                  <div>
                    <b>Email</b>
                    <span><a href={`mailto:${site.email}`}>{site.email}</a></span>
                  </div>
                </li>
                <li>
                  <span className="ic"><Icon name="pin" /></span>
                  <div>
                    <b>Head Office</b>
                    <span>{site.address}</span>
                  </div>
                </li>
                <li>
                  <span className="ic"><Icon name="heart" /></span>
                  <div>
                    <b>Volunteer</b>
                    <span><Link to="/volunteer">Sign up online</Link> or call the helpline</span>
                  </div>
                </li>
              </ul>
            </Reveal>

            <Reveal delay={1} className="panel">
              {sent === "api" ? (
                <FormSent
                  title="Message sent. Thank you!"
                  text={`We have your message and will reply to ${form.email}, usually within two working days.`}
                  onAgain={() => {
                    setForm({ ...form, message: "" });
                    setSent(false);
                    spam.reset();
                  }}
                />
              ) : sent ? (
                <MailReady
                  subject={`Website enquiry: ${form.subject}`}
                  lines={[`Name: ${form.name}`, `Email: ${form.email}`, "", form.message]}
                  onBack={() => setSent(false)}
                />
              ) : (
                <form onSubmit={submit}>
                  <h2 style={{ fontSize: "1.4rem", marginBottom: 18 }}>Send a message</h2>
                  <div className="form-grid form-grid--2">
                    <div>
                      <label className="label" htmlFor="f-name">Name</label>
                      <input id="f-name" className="field" required value={form.name} onChange={update("name")} />
                    </div>
                    <div>
                      <label className="label" htmlFor="f-email">Email</label>
                      <input id="f-email" className="field" type="email" required value={form.email} onChange={update("email")} />
                    </div>
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <label className="label" htmlFor="f-subject">Subject</label>
                    <select id="f-subject" className="field" value={form.subject} onChange={update("subject")}>
                      <option>General enquiry</option>
                      <option>Donation & Zakat</option>
                      <option>Volunteering</option>
                      <option>Partnership</option>
                      <option>Media & Press</option>
                    </select>
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <label className="label" htmlFor="f-message">Message</label>
                    <textarea id="f-message"
                      className="field"
                      rows={5}
                      required
                      value={form.message}
                      onChange={update("message")}
                      style={{ resize: "vertical" }}
                    />
                  </div>
                  {status === "ready" && <div className="mt-16">{spam.fields}</div>}
                  {error && <div className="form-error mt-16" role="alert">{error}</div>}
                  <button className="btn btn--primary btn--block btn--lg mt-24" type="submit" disabled={busy}>
                    {busy ? "Sending…" : status === "ready" ? "Send message" : "Prepare message"}
                  </button>
                </form>
              )}
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section section--soft anchor" id="faqs">
        <div className="container">
          <SectionHeading eyebrow="FAQs" title="Common *questions*" />
          <Faq />
        </div>
      </section>
    </>
  );
}
