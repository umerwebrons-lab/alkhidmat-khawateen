// Draws page-builder blocks on the website (and inside the CMS preview, where each block can be clicked).
import { createContext, useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Hero from "../components/Hero.jsx";
import Ticker from "../components/Ticker.jsx";
import ProgramExplorer from "../components/ProgramExplorer.jsx";
import PhotoGrid from "../components/PhotoGrid.jsx";
import Tilt from "../components/Tilt.jsx";
import Reveal from "../components/Reveal.jsx";
import CountUp from "../components/CountUp.jsx";
import SectionHeading, { accent } from "../components/SectionHeading.jsx";
import CauseGrid from "../components/CauseGrid.jsx";
import DonateCard from "../components/DonateCard.jsx";
import {
  impactStrip, moments, reachStats, featuredCauses, appeals, getInvolved, news, values, timeline, gallery, faqs,
} from "../data/content.js";
import { BLOCKS, STYLE_DEFAULTS } from "./schema.js";
import { cleanHtml, isExternal, safeHref } from "../lib/links.js";
import Programs from "../pages/Programs.jsx";
import Appeals from "../pages/Appeals.jsx";
import Events from "../pages/Events.jsx";
import Gallery from "../pages/Gallery.jsx";
import News from "../pages/News.jsx";
import Volunteer from "../pages/Volunteer.jsx";
import Contact from "../pages/Contact.jsx";
import Donate from "../pages/Donate.jsx";
import Zakat from "../pages/Zakat.jsx";

const TOOLS = { programs: Programs, appeals: Appeals, events: Events, gallery: Gallery, news: News, volunteer: Volunteer, contact: Contact, donate: Donate, zakat: Zakat };

/** Set by the CMS preview: blocks become clickable and show an outline. */
export const EditContext = createContext(null);

// ------------------------------------------------------------------------------------------------ helpers

/** Internal links use the router; anything else opens normally. */
export function SmartLink({ to = "", children, ...rest }) {
  if (!to) return <span {...rest}>{children}</span>;
  if (isExternal(to)) {
    const web = /^https?:|^\/\//i.test(to);
    return <a href={safeHref(to)} {...(web ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>{children}</a>;
  }
  return <Link to={to} {...rest}>{children}</Link>;
}

function Buttons({ items = [], align = "left", className = "" }) {
  const list = (items || []).filter((b) => b && b.label);
  if (!list.length) return null;
  return (
    <div className={`flex-wrap-gap ${align === "center" ? "blk-center" : ""} ${className}`}>
      {list.map((b, i) => (
        <SmartLink key={i} to={b.to} className={`btn btn--${b.style || "primary"} btn--lg`}>{b.label}</SmartLink>
      ))}
    </div>
  );
}

/** Rich text from the CMS. Links inside it to other pages of the site stay in the app. */
function RichText({ html, className = "" }) {
  const navigate = useNavigate();
  const onClick = (e) => {
    const a = e.target.closest?.("a[href]");
    const href = a?.getAttribute("href") || "";
    if (a && href.startsWith("/") && !href.startsWith("//") && !isExternal(href) && a.target !== "_blank") {
      e.preventDefault();
      navigate(href);
    }
  };
  return <div className={`prose ${className}`} onClick={onClick} dangerouslySetInnerHTML={{ __html: cleanHtml(html) }} />;
}

const Head = ({ p, left }) =>
  p.title || p.eyebrow || p.text ? <SectionHeading eyebrow={p.eyebrow} title={p.title} text={p.text} left={left} /> : null;

const MoreButton = ({ button, light }) =>
  button?.label ? (
    <div className="center mt-32">
      <SmartLink to={button.to} className={`btn ${light ? "btn--outline-light" : "btn--outline"} btn--lg`}>{button.label}</SmartLink>
    </div>
  ) : null;

function videoEmbed(url = "") {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { src: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0`, thumb: `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg` };
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { src: `https://player.vimeo.com/video/${vm[1]}?autoplay=1&dnt=1`, thumb: "" };
  return null;
}

function Video({ p }) {
  const [play, setPlay] = useState(false);
  const v = videoEmbed(p.url);
  if (!v) return <p className="muted center">Add a YouTube or Vimeo address to show a video here.</p>;
  return (
    <div className="blk-video">
      {play ? (
        <iframe src={v.src} title={p.title || "Video"} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      ) : (
        // Nothing loads from YouTube or Vimeo until the visitor chooses to play
        <button type="button" className="blk-video__start" onClick={() => setPlay(true)} aria-label={`Play video: ${p.title || "video"}`}>
          {(p.poster || v.thumb) && <img src={p.poster || v.thumb} alt="" loading="lazy" />}
          <span className="blk-video__play" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          </span>
          {p.title && <span className="blk-video__title">{p.title}</span>}
        </button>
      )}
    </div>
  );
}

function ImpactStrip() {
  const [replays, setReplays] = useState({});
  const replay = (i) => setReplays((r) => ({ ...r, [i]: (r[i] || 0) + 1 }));
  return (
    <div className="stat-grid">
      {impactStrip.map((s, i) => {
        const value = Number(s.value) || 0;
        return (
          <Reveal key={i} delay={i % 4}>
            <Tilt
              className="stat stat--glass" max={10} onClick={() => replay(i)} role="button" tabIndex={0} title="Replay counter"
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && replay(i)}
            >
              <span className="stat__refresh" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M20 11a8 8 0 1 0-2.3 5.7" />
                  <path d="M20 5v6h-6" strokeLinejoin="round" />
                </svg>
              </span>
              <div className="stat__value">
                <CountUp key={replays[i] || 0} value={value} prefix={s.prefix || ""} suffix={s.suffix || ""} decimals={value % 1 !== 0 ? 1 : 0} />
              </div>
              <div className="stat__label">{s.label}</div>
            </Tilt>
          </Reveal>
        );
      })}
    </div>
  );
}

const Reach = () => (
  <div className="reach">
    {reachStats.map((r, i) => (
      <Reveal key={i} delay={i % 3}>
        <SmartLink to={r.to} className="reach__item">
          <img className="reach__photo" src={r.photo} alt="" loading="lazy" />
          <span className="reach__text">
            <span className="reach__value">{r.value}</span>
            <span className="reach__label">{r.label}</span>
          </span>
        </SmartLink>
      </Reveal>
    ))}
  </div>
);

function AppealGrid({ limit, buttonLabel }) {
  const list = limit > 0 ? appeals.slice(0, limit) : appeals;
  return (
    <div className="appeal-grid">
      {list.map((a, i) => {
        const raised = Math.max(0, Math.min(100, Number(a.raised) || 0));
        const goal = Number(a.goal) || 100;
        return (
          <Reveal key={a.slug || i} delay={i} className="appeal">
            <div className="appeal__img" style={{ backgroundImage: `url(${a.image})` }} />
            <div className="appeal__body">
              <h3>{a.title}</h3>
              <p>{a.text}</p>
              <div className="bar"><div className="bar__fill" style={{ width: `${raised}%` }} /></div>
              <div className="appeal__nums">
                <span><b>{raised}%</b> funded</span>
                <span>{Math.max(0, goal - raised)}% to go</span>
              </div>
              <Link to={`/donate?cause=${a.causeId || a.slug}`} className="btn btn--primary btn--block mt-16">{buttonLabel || "Donate now"}</Link>
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ blocks

const R = {
  heading: ({ p }) => <SectionHeading eyebrow={p.eyebrow} title={p.title} text={p.text} left={p.align === "left"} />,
  text: ({ p }) => <RichText html={p.html} className={p.align === "center" ? "center" : ""} />,
  image: ({ p }) => {
    const img = <img src={p.src} alt={p.alt || ""} loading="lazy" className={`blk-image__img blk-ratio-${p.ratio || "auto"}`} />;
    return (
      <figure className="blk-image">
        {p.to ? <SmartLink to={p.to}>{img}</SmartLink> : img}
        {p.caption && <figcaption>{p.caption}</figcaption>}
      </figure>
    );
  },
  buttons: ({ p }) => <Buttons items={p.buttons} align={p.align} />,
  quote: ({ p }) => (
    <Reveal>
      <blockquote className="quote blk-quote">“{p.text}”{p.source && <cite>{p.source}</cite>}</blockquote>
    </Reveal>
  ),
  checklist: ({ p }) => (
    <ul className="feature__list">
      {(p.items || []).map((it, i) => (
        <li key={i}>
          <span className="tick">✓</span>
          <div><b>{it.title}</b>{it.text && <><br /><span className="muted">{it.text}</span></>}</div>
        </li>
      ))}
    </ul>
  ),
  video: ({ p }) => <Video p={p} />,
  spacer: ({ p }) => <div className={`blk-spacer blk-spacer--${p.size || "md"}`} aria-hidden="true" />,
  divider: () => <hr className="divider" />,
  columns: ({ p, nested }) => {
    const cols = p.cols || [];
    return (
      <div className={`blk-cols blk-cols--${cols.length} ${p.valign === "center" ? "blk-cols--middle" : ""}`}>
        {cols.map((c, i) => (
          <div className="blk-col" key={i}>
            <BlockList blocks={c.blocks || []} nested />
          </div>
        ))}
      </div>
    );
  },
  "page-hero": ({ p }) => (
    <section className="page-hero">
      {p.image && <img className="page-hero__photo" src={p.image} alt="" />}
      <div className="container page-hero__inner">
        {p.crumb && (
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>{p.crumb}</span>
          </div>
        )}
        <h1>{accent(p.title)}</h1>
        {p.text && <p>{p.text}</p>}
        <Buttons items={p.buttons} className="mt-24" />
      </div>
    </section>
  ),
  cta: ({ p }) => (
    <Reveal className={`cta-banner ${p.image ? "cta-banner--photo" : ""}`}>
      {p.image && <img className="cta-banner__photo" src={p.image} alt="" loading="lazy" />}
      <h2>{accent(p.title)}</h2>
      {p.text && <p>{p.text}</p>}
      <Buttons items={p.buttons} />
    </Reveal>
  ),
  "media-text": ({ p }) => (
    <div className={`feature ${p.reverse ? "blk-feature--reverse" : ""}`}>
      <Reveal className="feature__media" style={{ backgroundImage: `url(${p.image})` }} />
      <Reveal delay={1}>
        {p.eyebrow && <span className="eyebrow">{p.eyebrow}</span>}
        {p.title && <h2 className="blk-feature__title">{accent(p.title)}</h2>}
        {p.html && <RichText html={p.html} className="lead blk-feature__text" />}
        {p.list?.length > 0 && (
          <ul className="feature__list">
            {p.list.map((it, i) => (
              <li key={i}>
                <span className="tick">✓</span>
                <div><b>{it.title}</b>{it.text && <><br /><span className="muted">{it.text}</span></>}</div>
              </li>
            ))}
          </ul>
        )}
        <Buttons items={p.buttons} className="mt-24" />
      </Reveal>
    </div>
  ),
  cards: ({ p }) => (
    <>
      <Head p={p} />
      <div className={`card-grid blk-grid--${p.columns || 3}`}>
        {(p.items || []).map((c, i) => (
          <Reveal key={i} delay={i % 3}>
            <Tilt className="card card--photo" max={7}>
              {c.image && <div className="card__photo"><img src={c.image} alt="" loading="lazy" /></div>}
              <h3>{c.title}</h3>
              {c.text && <p>{c.text}</p>}
              {c.to && (
                <SmartLink to={c.to} className="btn btn--ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>
                  {c.linkLabel || "Learn more"} →
                </SmartLink>
              )}
            </Tilt>
          </Reveal>
        ))}
      </div>
    </>
  ),
  stats: ({ p }) => (
    <>
      <Head p={p} />
      <ul className="facts">
        {(p.items || []).map((s, i) => (
          <li key={i}><b>{s.value}</b><span>{s.label}</span></li>
        ))}
      </ul>
    </>
  ),
  faq: ({ p }) => (
    <>
      <Head p={p} />
      <div className="faq">
        {(p.source === "own" ? p.items || [] : faqs).map((f, i) => (
          <details className="faq__item" key={i}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </>
  ),
  photos: ({ p, style }) => {
    const list = p.source === "gallery" ? gallery : p.source === "moments" ? moments : (p.images || []).filter((x) => x.src);
    return (
      <>
        <Head p={p} />
        <PhotoGrid photos={list} className={p.source === "moments" ? "gallery-grid moments" : "gallery-grid"} />
        <MoreButton button={p.button} light={style.bg === "deep" || style.bg === "image"} />
      </>
    );
  },

  "hero-slider": () => <Hero />,
  ticker: () => <Ticker />,
  "impact-strip": () => <ImpactStrip />,
  "program-explorer": ({ p }) => (
    <>
      <Head p={p} />
      <ProgramExplorer />
      <MoreButton button={p.button} />
    </>
  ),
  reach: ({ p }) => (
    <>
      <Head p={p} />
      <Reach />
    </>
  ),
  "featured-causes": ({ p }) => (
    <>
      <Head p={p} />
      {p.zakatButton && (
        <p className="center zakat-cta">
          <Link className="btn btn--outline" to="/zakat">Calculate your Zakat →</Link>
        </p>
      )}
      <div className="cause-grid">
        {featuredCauses.map((c, i) => (
          <Reveal key={c.slug || i} delay={i} className="cause">
            <div className="cause__img" style={{ backgroundImage: `url(${c.image})` }} />
            <div className="cause__overlay" />
            <div className="cause__body">
              <h3>{c.title}</h3>
              <p>{c.text}</p>
              <SmartLink to={c.to} className="btn btn--light">{p.buttonLabel || "Donate now →"}</SmartLink>
            </div>
          </Reveal>
        ))}
      </div>
    </>
  ),
  appeals: ({ p }) => (
    <>
      <Head p={p} />
      <AppealGrid limit={Number(p.limit) || 0} buttonLabel={p.buttonLabel} />
    </>
  ),
  "get-involved": ({ p }) => (
    <>
      <Head p={p} />
      <div className="card-grid">
        {getInvolved.map((g, i) => (
          <Reveal key={i} delay={i % 3}>
            <Tilt className="card card--photo" max={7}>
              <div className="card__photo"><img src={g.image} alt="" loading="lazy" /></div>
              <h3>{g.title}</h3>
              <p>{g.text}</p>
              {g.cta?.label && (
                <SmartLink to={g.cta.to} className="btn btn--ghost" style={{ alignSelf: "flex-start", paddingLeft: 0 }}>
                  {g.cta.label} →
                </SmartLink>
              )}
            </Tilt>
          </Reveal>
        ))}
      </div>
    </>
  ),
  "latest-news": ({ p }) => (
    <>
      <Head p={p} />
      <div className="news-grid">
        {news.slice(0, Number(p.limit) || 3).map((n, i) => (
          <Reveal key={i} delay={i} className="news-card">
            <div className="news-card__img"><img src={n.image} alt="" loading="lazy" /></div>
            <div className="news-card__body">
              <span className="tag">{n.category}</span>
              <h3>{n.title}</h3>
              <p>{n.excerpt}</p>
              <div className="news-card__meta">{n.date}</div>
            </div>
          </Reveal>
        ))}
      </div>
      <MoreButton button={p.button} />
    </>
  ),
  values: ({ p }) => (
    <>
      <Head p={p} />
      <div className="card-grid value-grid">
        {values.map((v, i) => (
          <Reveal key={i} delay={i} className="value">
            <h3>{v.title}</h3>
            <p>{v.text}</p>
          </Reveal>
        ))}
      </div>
    </>
  ),
  timeline: ({ p }) => (
    <>
      <Head p={p} />
      <ul className="timeline">
        {timeline.map((t, i) => (
          <Reveal as="li" key={i} delay={i}>
            <b>{t.year}</b> — {t.text}
          </Reveal>
        ))}
      </ul>
    </>
  ),
  "cause-grid": ({ p }) => (
    <>
      <Head p={p} />
      <CauseGrid />
    </>
  ),
  "donate-box": ({ p }) => (
    <>
      <Head p={p} />
      <div className="blk-donate-box">
        <DonateCard initialCause={p.cause} />
      </div>
    </>
  ),
  module: ({ p }) => {
    const Tool = TOOLS[p.name];
    return Tool ? <Tool /> : null;
  },
};

// ------------------------------------------------------------------------------------------------ layout

function Block({ block, nested }) {
  const def = BLOCKS[block.type];
  const Render = R[block.type];
  if (!def || !Render) return null;
  const style = { ...STYLE_DEFAULTS, ...(def.style || {}), ...(Array.isArray(block.style) ? {} : block.style || {}) };
  const p = Array.isArray(block.props) ? {} : block.props || {};
  const body = <Render p={p} style={style} nested={nested} />;
  const hide = style.hide && style.hide !== "none" ? `blk-hide-${style.hide}` : "";
  const still = style.animate === false ? "blk-still" : "";

  if (nested) return <div className={`blk-inner ${hide} ${still}`}>{body}</div>;
  if (def.bare) return hide || still ? <div className={`${hide} ${still}`}>{body}</div> : body;

  const bg = { soft: "section--soft", deep: "section--deep", image: "section--deep blk-photo" }[style.bg] || "";
  const cls = ["section", bg, style.pad !== "md" && `blk-pad-${style.pad}`, hide, still, style.anchor && "anchor"].filter(Boolean).join(" ");
  const css = style.bg === "image" && style.bgImage ? { "--blk-photo": `url("${String(style.bgImage).replace(/"/g, "")}")` } : undefined;
  const width = style.width && style.width !== "normal" ? `blk-w-${style.width}` : "";
  return (
    <section className={cls} id={style.anchor || undefined} style={css}>
      <div className={`container ${width}`}>{body}</div>
    </section>
  );
}

/** Wraps each block in the CMS preview so it can be selected. */
function EditFrame({ block, children }) {
  const edit = useContext(EditContext);
  if (!edit) return children;
  const selected = edit.selected === block.id;
  return (
    <div
      className={`blk-edit ${selected ? "is-selected" : ""}`}
      data-bid={block.id}
      onClickCapture={(e) => {
        // the outermost frame sees the click first: pick the innermost block under the pointer
        e.preventDefault();
        e.stopPropagation();
        edit.select(e.target.closest("[data-bid]")?.dataset.bid || block.id);
      }}
    >
      <span className="blk-edit__tag">{BLOCKS[block.type]?.label || block.type}</span>
      {children}
    </div>
  );
}

export function BlockList({ blocks = [], nested = false }) {
  return (blocks || []).map((b) => (
    <EditFrame key={b.id} block={b}>
      <Block block={b} nested={nested} />
    </EditFrame>
  ));
}

export default function BlockPage({ doc }) {
  return <BlockList blocks={doc?.blocks || []} />;
}
