import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="section" style={{ minHeight: "60vh", display: "grid", placeItems: "center" }}>
      <div className="container text-center">
        <div style={{ fontSize: "5rem", fontWeight: 800, color: "var(--brand-600)", lineHeight: 1 }}>
          404
        </div>
        <h1 style={{ marginTop: 12, fontSize: "2rem" }}>Page not found</h1>
        <p className="muted" style={{ marginTop: 10 }}>
          The page you're looking for may have moved or no longer exists.
        </p>
        <div className="flex-wrap-gap" style={{ justifyContent: "center", marginTop: 24 }}>
          <Link to="/" className="btn btn--primary btn--lg">
            Back to home
          </Link>
          <Link to="/donate" className="btn btn--outline btn--lg">
            Donate
          </Link>
        </div>
      </div>
    </section>
  );
}
