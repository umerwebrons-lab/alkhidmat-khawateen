import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { gallery } from "../data/content.js";

export default function Gallery() {
  const [active, setActive] = useState(null);

  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>Gallery</span>
          </div>
          <h1>Gallery</h1>
          <p>
            Moments of dignity, resilience and hope from our work across
            Pakistan.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="gallery-grid">
            {gallery.map((g, i) => (
              <Reveal
                key={i}
                delay={i % 4}
                className="gallery__item"
                style={{ cursor: "pointer" }}
                onClick={() => setActive(g)}
              >
                <img src={g.src} alt={g.caption} />
                <div className="gallery__cap">{g.caption}</div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {active && (
        <div
          onClick={() => setActive(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(1,29,54,0.94)",
            zIndex: 100,
            display: "grid",
            placeItems: "center",
            padding: 24,
            cursor: "zoom-out",
          }}
        >
          <button
            onClick={() => setActive(null)}
            aria-label="Close"
            style={{
              position: "absolute",
              top: 20,
              right: 24,
              color: "#fff",
              background: "rgba(255,255,255,0.15)",
              border: "none",
              width: 46,
              height: 46,
              borderRadius: "50%",
              fontSize: "1.4rem",
            }}
          >
            ×
          </button>
          <img
            src={active.src}
            alt={active.caption}
            style={{
              maxWidth: "92vw",
              maxHeight: "84vh",
              borderRadius: 18,
              boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
            }}
          />
          <div style={{ position: "absolute", bottom: 28, color: "#fff", fontSize: "0.95rem" }}>
            {active.caption}
          </div>
        </div>
      )}
    </>
  );
}
