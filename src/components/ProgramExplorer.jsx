import { useState } from "react";
import { Link } from "react-router-dom";
import { programs } from "../data/content.js";

// Pick a programme thumbnail to see its photo, summary and figures.
export default function ProgramExplorer() {
  const [i, setI] = useState(0);
  const p = programs[i];

  return (
    <div className="explorer">
      <div className="explorer__stage" id="explorer-stage" aria-live="polite">
        <div className="explorer__media">
          <img key={p.slug} src={p.poster || p.photo} alt={p.title} />
        </div>
        <div className="explorer__body" key={p.slug}>
          <img className="explorer__icon" src={p.icon} alt="" />
          <h3>{p.title}</h3>
          <p>{p.summary}</p>
          <div className="card__meta">
            <div>
              <span className="n">{p.beneficiaries}</span>
              <span className="l">Beneficiaries, 2023–25</span>
            </div>
            <div>
              <span className="n">{p.spend}</span>
              <span className="l">Spend</span>
            </div>
          </div>
          <div className="offer__actions mt-24">
            <Link to={`/donate?cause=${p.causeId || p.slug}`} className="btn btn--primary">
              Donate<span className="sr-only"> to {p.title}</span>
            </Link>
            <Link to={`/programs/${p.slug}`} className="btn btn--outline">
              Read more<span className="sr-only"> about {p.title}</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="explorer__thumbs" role="group" aria-label="Choose a programme">
        {programs.map((x, n) => (
          <button
            key={x.slug}
            type="button"
            className={`explorer__thumb ${n === i ? "is-active" : ""}`}
            aria-pressed={n === i}
            aria-controls="explorer-stage"
            onClick={() => setI(n)}
          >
            <img src={x.poster || x.photo} alt="" loading="lazy" />
            <span>{x.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
