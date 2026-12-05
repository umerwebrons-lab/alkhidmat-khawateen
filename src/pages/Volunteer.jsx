import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import MailReady from "../components/MailReady.jsx";
import FormSent from "../components/FormSent.jsx";
import { useAntiSpam } from "../components/AntiSpam.jsx";
import { useAuth } from "../lib/auth.jsx";
import { post } from "../lib/api.js";
import Icon from "../components/Icon.jsx";
import { site } from "../data/content.js";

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
  const [sent, setSent] = useState(false); // false | "mail" | "api"
  const { status } = useAuth();
  const spam = useAntiSpam();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    interest: roles[0],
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
      await post("forms/volunteer.php", { ...form, ...spam.payload() });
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
        <img className="page-hero__photo" src="/images/work/disaster-management/rehab.jpg" alt="" />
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
            title="Give your time, *gain a purpose*"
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
          <SectionHeading eyebrow="Open Roles" title="Where you can *help*" />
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
                title="Register your *interest*"
                text={status === "ready" ? "Tell us a little about yourself and our volunteer team will be in touch." : "Tell us a little about yourself, then send us the prepared email to register."}
              />
              <ul className="info-list" style={{ marginTop: 24 }}>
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
              </ul>
            </div>

            <Reveal className="panel">
              {sent === "api" ? (
                <FormSent
                  title="Application received. JazakAllah khair!"
                  text={`Our volunteer team will call you on ${form.phone} to find the right role for you.`}
                />
              ) : sent ? (
                <MailReady
                  subject={`Volunteer application: ${form.interest}`}
                  lines={[`Name: ${form.name}`, `Phone: ${form.phone}`, `Email: ${form.email}`, `City: ${form.city}`, `Interest: ${form.interest}`, "", form.message]}
                  onBack={() => setSent(false)}
                />
              ) : (
                <form onSubmit={submit}>
                  <h2 style={{ fontSize: "1.4rem", marginBottom: 18 }}>Volunteer form</h2>
                  <div className="form-grid form-grid--2">
                    <div>
                      <label className="label" htmlFor="f-full-name">Full name</label>
                      <input id="f-full-name" className="field" required value={form.name} onChange={update("name")} />
                    </div>
                    <div>
                      <label className="label" htmlFor="f-phone">Phone</label>
                      <input id="f-phone" className="field" required value={form.phone} onChange={update("phone")} />
                    </div>
                    <div>
                      <label className="label" htmlFor="f-email">Email</label>
                      <input id="f-email" className="field" type="email" required value={form.email} onChange={update("email")} />
                    </div>
                    <div>
                      <label className="label" htmlFor="f-city">City</label>
                      <input id="f-city" className="field" value={form.city} onChange={update("city")} />
                    </div>
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <label className="label" htmlFor="f-area-of-interest">Area of interest</label>
                    <select id="f-area-of-interest" className="field" value={form.interest} onChange={update("interest")}>
                      {roles.map((r) => (
                        <option key={r} value={r}>
                          {r.replace(/^\s/, "")}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <label className="label" htmlFor="f-message">Message (optional)</label>
                    <textarea id="f-message"
                      className="field"
                      rows={4}
                      value={form.message}
                      onChange={update("message")}
                      style={{ resize: "vertical" }}
                    />
                  </div>
                  {status === "ready" && <div className="mt-16">{spam.fields}</div>}
                  {error && <div className="form-error mt-16" role="alert">{error}</div>}
                  <button className="btn btn--primary btn--block btn--lg mt-24" type="submit" disabled={busy}>
                    {busy ? "Sending…" : status === "ready" ? "Send application" : "Prepare application"}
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
