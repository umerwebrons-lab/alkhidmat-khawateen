import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { gallery } from "../data/content.js";

export default function Gallery() {
  const [index, setIndex] = useState(null);
  const dialog = useRef(null);
  const opener = useRef(null);
  const open = index !== null;
  const active = open ? gallery[index] : null;
  const step = useCallback((d) => setIndex((i) => (i + d + gallery.length) % gallery.length), []);

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      opener.current?.focus();
    };
  }, [open]);

  const onKey = (e) => {
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  };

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
                key={g.src}
                as="button"
                type="button"
                delay={i % 4}
                className="gallery__item"
                onClick={(e) => {
                  opener.current = e.currentTarget;
                  setIndex(i);
                }}
              >
                <img src={g.src} alt={g.caption} loading="lazy" />
                <span className="gallery__cap" aria-hidden="true">{g.caption}</span>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {active && (
        <dialog
          ref={dialog}
          className="lightbox"
          aria-label="Photo viewer"
          onClose={() => setIndex(null)}
          onKeyDown={onKey}
          onClick={(e) => e.target === e.currentTarget && setIndex(null)}
        >
          <img src={active.src} alt={active.caption} />
          <p aria-live="polite">{active.caption} · {index + 1} of {gallery.length}</p>
          <div className="lightbox__bar">
            <button type="button" onClick={() => step(-1)} aria-label="Previous photo">‹</button>
            <button type="button" onClick={() => setIndex(null)} aria-label="Close" autoFocus>×</button>
            <button type="button" onClick={() => step(1)} aria-label="Next photo">›</button>
          </div>
        </dialog>
      )}
    </>
  );
}
