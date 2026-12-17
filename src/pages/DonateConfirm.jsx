// Where the bank sends the donor back to. The result always comes from our server, which asks the bank;
// nothing in the address bar is believed. Preview copies show clearly marked sample results instead.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Steps from "../components/Steps.jsx";
import CopyButton from "../components/CopyButton.jsx";
import { useAuth } from "../lib/auth.jsx";
import { post } from "../lib/api.js";
import { DEMO } from "../lib/demo.js";
import { site } from "../data/content.js";

const TRIES = 6; // automatic checks while the bank is still confirming
const SAMPLES = [["paid", "Successful"], ["pending", "Still confirming"], ["declined", "Declined"]];

export default function DonateConfirm() {
  const [params] = useSearchParams();
  const demo = DEMO && params.get("demo") === "1";
  const path = useParams(); // /donate/confirm/<ref>/<token> (what the bank returns to); the old ?ref=&t= form still works
  const ref = path.ref || params.get("ref") || "";
  const [token, setToken] = useState(path.t || params.get("t") || "");
  const { status } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const tries = useRef(0);
  const [sample, setSample] = useState("paid");

  const ask = useCallback(
    async (action = "status") => {
      setBusy(true);
      setError("");
      try {
        const res = await post("donations/payment.php", { ref, t: token, action });
        if (res.payUrl) return window.location.assign(res.payUrl);
        setData(res);
        if (res.token) setToken(res.token);
      } catch (e) {
        setError(e.message);
      }
      setBusy(false);
    },
    [ref, token]
  );

  useEffect(() => {
    if (!demo && ref && token && status === "ready") ask();
  }, [demo, ref, token, status, ask]);

  useEffect(() => {
    if (data?.state !== "pending" || tries.current >= TRIES) return undefined;
    const t = setTimeout(() => {
      tries.current += 1;
      ask();
    }, 5000);
    return () => clearTimeout(t);
  }, [data, ask]);

  let body;
  if (demo) {
    let d = {};
    try {
      d = JSON.parse(sessionStorage.getItem("akt:demo")) || {};
    } catch {}
    const result = { ref: "SAMPLE-0000", cause: d.cause || "Where Most Needed", gift: d.gift, amount: d.amount || 5000, state: sample, receiptNo: sample === "paid" ? "SAMPLE" : null };
    body = (
      <>
        <div className="preview-switch">
          <p><b>Preview: sample screen.</b> No card was used and no money was taken. See each result:</p>
          <div className="chips" role="group" aria-label="Sample result">
            {SAMPLES.map(([v, label]) => (
              <button key={v} type="button" className={`chip ${sample === v ? "is-active" : ""}`} aria-pressed={sample === v} onClick={() => setSample(v)}>{label}</button>
            ))}
          </div>
        </div>
        <Result key={sample} data={result} demo onRetry={() => setSample("paid")} />
      </>
    );
  } else if (!ref || !token) {
    body = <Message title="No payment to show" text="Start a donation and you will see its result here." />;
  } else if (status === "offline") {
    body = <Message title="We can't check this payment right now" text={`Your payment is not lost. Please reload in a few minutes, or call ${site.phone} and quote ${ref}.`} />;
  } else if (data) {
    body = <Result data={data} busy={busy} error={error} onRetry={() => ask("retry")} onCheck={() => ask()} />;
  } else if (error) {
    body = <Message title="We couldn't check this payment" text={`${error} If money left your account, call ${site.phone} and quote ${ref}.`} retry={() => ask()} />;
  } else {
    body = (
      <div className="processing" role="status">
        <span className="processing__ring" aria-hidden="true" />
        <h2>Checking with the bank…</h2>
      </div>
    );
  }

  return (
    <section className="section">
      <div className="container confirm">
        <h1 className="sr-only">Donation confirmation</h1>
        <Steps step={4} />
        <div className="panel">{body}</div>
      </div>
    </section>
  );
}

function Message({ title, text, retry }) {
  return (
    <div className="pledge-done" role="status">
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      <div className="flex-wrap-gap confirm__actions">
        {retry && <button type="button" className="btn btn--primary" onClick={retry}>Try again</button>}
        <Link className="btn btn--outline" to="/donate">Go to Donate</Link>
      </div>
    </div>
  );
}

const VIEWS = {
  paid: { title: "Payment received. JazakAllah khair!", text: "Your gift has reached us. We have emailed your receipt.", icon: <path d="m5 12.5 4.2 4.2L19 7" /> },
  pending: { title: "Waiting for the bank to confirm", text: "This usually takes less than a minute. Please do not pay again yet.", icon: <path d="M12 7v5l3.5 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" /> },
  declined: { title: "The payment did not go through", text: "No money was taken by this attempt. You can try again with the same or another card.", icon: <path d="m7 7 10 10M17 7 7 17" /> },
};

function Result({ data, demo, busy, error, onRetry, onCheck }) {
  const view = VIEWS[data.state] || VIEWS.pending;
  const { user } = useAuth();
  return (
    <div className={`pledge-done result result--${data.state}`} role="status">
      <span className="pledge-done__ic" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {view.icon}
        </svg>
      </span>
      <h2>{view.title}</h2>
      <p className="muted">{view.text}</p>

      <dl className="result__list">
        <div><dt>Amount</dt><dd>PKR {Number(data.amount).toLocaleString()}</dd></div>
        <div><dt>Cause</dt><dd>{data.cause}{data.gift ? ` · ${data.gift}` : ""}</dd></div>
        <div><dt>Reference</dt><dd>{data.ref}</dd></div>
        {data.receiptNo && <div><dt>Receipt no.</dt><dd>{data.receiptNo}</dd></div>}
      </dl>

      {error && <div className="form-error mt-16" role="alert">{error}</div>}

      <div className="flex-wrap-gap confirm__actions">
        {data.state === "paid" && (
          <>
            <Link className="btn btn--primary" to={user ? "/account" : "/register?next=/account"}>{user ? "View my donations" : "Get my receipt online"}</Link>
            <button type="button" className="btn btn--outline" onClick={() => window.print()}>Print</button>
            <Link className="btn btn--ghost" to="/donate">Donate again</Link>
          </>
        )}
        {data.state === "pending" && (
          <>
            <button type="button" className="btn btn--primary" disabled={busy || demo} onClick={onCheck}>{busy ? "Checking…" : "Check again"}</button>
            <CopyButton className="btn btn--outline" label="Copy reference" text={data.ref} />
          </>
        )}
        {data.state === "declined" && (
          <>
            <button type="button" className="btn btn--primary" disabled={busy} onClick={onRetry}>{busy ? "Opening…" : "Try the payment again"}</button>
            <Link className="btn btn--outline" to="/donate#bank-accounts">Other ways to give</Link>
          </>
        )}
      </div>
      <p className="muted confirm__help">Questions? Call {site.phone} or email {site.email}.</p>
    </div>
  );
}
