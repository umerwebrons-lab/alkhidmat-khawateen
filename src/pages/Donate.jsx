import { Link, useLocation } from "react-router-dom";
import DonateFlow from "../components/DonateFlow.jsx";
import CauseGrid from "../components/CauseGrid.jsx";
import CopyButton from "../components/CopyButton.jsx";
import Reveal from "../components/Reveal.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import { bankDetails } from "../data/content.js";

export default function Donate() {
  const { search } = useLocation();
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
        <SectionHeading eyebrow="Choose Where to Give" title="All programmes and appeals" />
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

      <section className="section section--soft">
        <div className="container">
          <Reveal className="section-head">
            <span className="eyebrow">Other Ways to Give</span>
            <h2 style={{ marginTop: 16, fontSize: "clamp(1.8rem,3.6vw,2.6rem)" }}>
              Bank transfer & doorstep collection
            </h2>
            <p>
              Prefer to give directly? Deposit into any of our accounts or call
              the helpline for doorstep collection.
            </p>
          </Reveal>

          <div className="card-grid" style={{ marginTop: 36 }}>
            {bankDetails.map((b, i) => (
              <Reveal key={i} delay={i} className="card">
                <h3>{b.bank}</h3>
                <p style={{ marginTop: 8 }}>{b.title}</p>
                <div className="card__meta" style={{ borderTop: "1px dashed var(--line)", marginTop: 16 }}>
                  <div>
                    <span className="l">Account No.</span>
                    <span className="n" style={{ fontSize: "0.95rem" }}>{b.account}</span>
                  </div>
                  <div>
                    <span className="l">IBAN</span>
                    <span className="n" style={{ fontSize: "0.95rem" }}>{b.iban}</span>
                  </div>
                </div>
                {/0{6}/.test(b.account) ? (
                  <p className="notice mt-16">Account details are awaiting confirmation. Please call the helpline before transferring.</p>
                ) : (
                  <div className="flex-wrap-gap mt-16">
                    <CopyButton label="Copy account no." text={b.account} />
                    <CopyButton label="Copy IBAN" text={b.iban} />
                  </div>
                )}
              </Reveal>
            ))}
          </div>

          <p className="muted center mt-32" style={{ fontSize: "0.9rem" }}>
            For cheque or bank-draft pickup, call <b>0800-77778</b> and our
            representative will collect it from your door.
          </p>
        </div>
      </section>
    </>
  );
}
