import { Link } from "react-router-dom";
import { programs } from "../data/content.js";

// Slow, endless band of programme names under the hero. The list is rendered twice
// so the CSS loop (translateX -50%) is seamless; the copy is hidden from screen readers.
export default function Ticker() {
  const items = programs.map((p) => (
    <Link key={p.slug} to={`/programs/${p.slug}`} className="ticker__item">
      <img src={p.icon} alt="" />
      {p.title}
    </Link>
  ));
  return (
    <nav className="ticker" aria-label="Our programmes">
      <div className="ticker__track">
        <div className="ticker__group">{items}</div>
        <div className="ticker__group" aria-hidden="true" inert="">
          {items}
        </div>
      </div>
    </nav>
  );
}
