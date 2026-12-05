import { useState } from "react";
import { Link } from "react-router-dom";
import { donateCauses, causeGroups } from "../data/content.js";

// Every way to give, as picture cards. Choosing one preselects it in the donation form.
export default function CauseGrid({ selected }) {
  const [group, setGroup] = useState("All");
  const list = donateCauses.filter((c) => group === "All" || c.group === group);

  return (
    <>
      <div className="flex-wrap-gap cause-filter">
        {["All", ...causeGroups].map((g) => (
          <button key={g} type="button" aria-pressed={group === g} className={`btn btn--sm ${group === g ? "btn--primary" : "btn--outline"}`} onClick={() => setGroup(g)}>
            {g}
          </button>
        ))}
      </div>
      <div className="offer-grid">
        {list.map((c) => (
          <article key={c.id} className={`offer ${selected === c.id ? "is-active" : ""}`}>
            <img src={c.image} alt="" loading="lazy" style={{ objectPosition: c.focus }} />
            <div className="offer__body">
              <h3>{c.name}</h3>
              <p>{c.blurb}</p>
              <div className="offer__actions">
                <Link to={`/donate?cause=${c.id}`} className="btn btn--primary btn--sm">Donate now</Link>
                {c.page && <Link to={c.page} className="text-link">Learn more</Link>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
