import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import DonateFlow from "../components/DonateFlow.jsx";
import CauseGrid from "../components/CauseGrid.jsx";
import CopyButton from "../components/CopyButton.jsx";
import Reveal from "../components/Reveal.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import { bankDetails, bankNtn, site } from "../data/content.js";

const cities = [...new Set(bankDetails.map((b) => b.city))];

export default function Donate() {
  const { search } = useLocation();
  const [city, setCity] = useState(cities[0]);
  const selected = new URLSearchParams(search).get("cause");

  const form = (
    <section className="section" id="give" key="form">
      <div className="container">
        <DonateFlow key={search} />
      </div>
    </section>
  );
  const offers = (
    <section className="section section--soft" id="causes" key="causes">
      <div className="container">
        <SectionHeading eyebrow="Choose Where to Give" title="All programmes and *appeals*" />
        <CauseGrid selected={selected} />
      </div>
    </section>
  );

  return (
    <>
      <section className="page-hero">
        <img className="page-hero__photo" src="/images/work/community-services/g4.jpg" alt="" />
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>Donate</span>
          </div>
          <h1>Make a Donation</h1>
          <p>
            Every gift is Zakat-eligible. Pick a programme or appeal, then choose
            your amount, or arrange doorstep collection.
          </p>
        </div>
      </section>

      {/* Arriving with a chosen cause goes straight to the form; otherwise browse first. */}
      {selected ? [form, offers] : [offers, form]}

      <section className="section section--soft anchor" id="bank-accounts">
        <div className="container">
          <Reveal className="section-head">
            <span className="eyebrow">Other Ways to Give</span>
            <h2 className="section-head__title">
              Bank transfer & <em>doorstep collection</em>
            </h2>
            <p>
              Prefer to give directly? Deposit into any of our accounts or call
              the helpline for doorstep collection.
            </p>
          </Reveal>

          <div className="bank-tabs" role="tablist" aria-label="Accounts by city">
            {cities.map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={city === c}
                className={`bank-tab ${city === c ? "is-active" : ""}`}
                onClick={() => setCity(c)}
              >
                {c}
                <span className="bank-tab__n">{bankDetails.filter((b) => b.city === c).length}</span>
              </button>
            ))}
          </div>

          <div className="bank-grid" role="tabpanel" aria-label={`${city} accounts`}>
            {bankDetails.filter((b) => b.city === city).map((b) => (
              <article key={b.iban} className="bank-card">
                <header>
                  <h3>{b.bank}</h3>
                  <span className="bank-card__city">{b.city}</span>
                </header>
                <dl>
                  <div><dt>Account title</dt><dd>{b.title}</dd></div>
                  <div><dt>Account no.</dt><dd className="mono">{b.account}</dd></div>
                  <div><dt>IBAN</dt><dd className="mono">{b.iban.replace(/(.{4})/g, "$1 ").trim()}</dd></div>
                  <div><dt>Branch</dt><dd>{b.branch}</dd></div>
                  <div><dt>SWIFT</dt><dd className="mono">{b.swift}</dd></div>
                  {b.contact && <div><dt>Contact</dt><dd>{b.contact}</dd></div>}
                </dl>
                <div className="flex-wrap-gap bank-card__copy">
                  <CopyButton label="Copy account no." text={b.account} />
                  <CopyButton label="Copy IBAN" text={b.iban} />
                </div>
              </article>
            ))}
          </div>

          <p className="muted center mt-32" style={{ fontSize: "0.9rem" }}>
            NTN {bankNtn}. After transferring, share the receipt with us at <b>{site.phone}</b> or{" "}
            <a className="text-link" href={`mailto:${site.email}`}>{site.email}</a> so we can confirm your gift.
            For cheque or bank-draft pickup, call the helpline and our representative will collect it from your door.
          </p>
        </div>
      </section>
    </>
  );
}
