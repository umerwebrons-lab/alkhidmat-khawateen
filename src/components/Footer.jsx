import { Link } from "react-router-dom";
import { site, socials } from "../data/content.js";

const columns = [
  {
    title: "Our Work",
    links: [
      { label: "Our Work", to: "/programs" },
      { label: "Appeals", to: "/appeals" },
      { label: "Events", to: "/events" },
      { label: "Gallery", to: "/gallery" },
    ],
  },
  {
    title: "Get Involved",
    links: [
      { label: "Donate", to: "/donate" },
      { label: "Zakat Calculator", to: "/zakat" },
      { label: "Volunteer", to: "/volunteer" },
      { label: "Latest News", to: "/news" },
      { label: "Contact", to: "/contact" },
    ],
  },
  {
    title: "About",
    links: [
      { label: "Who We Are", to: "/about" },
      { label: "Our Impact", to: "/about#impact" },
      { label: "Transparency", to: "/about#values" },
      { label: "FAQs", to: "/contact#faqs" },
    ],
  },
];

const socialIcons = {
  F: "M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.6-.1-1.4-.2-2.3-.2-2.3 0-3.9 1.4-3.9 4V11H7.8v3h2.4v7h3.3Z",
  I: "M12 8.1A3.9 3.9 0 1 0 12 15.9 3.9 3.9 0 0 0 12 8.1Zm0 6.4a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5ZM17.8 4H6.2A2.2 2.2 0 0 0 4 6.2v11.6A2.2 2.2 0 0 0 6.2 20h11.6a2.2 2.2 0 0 0 2.2-2.2V6.2A2.2 2.2 0 0 0 17.8 4Zm.8 13.8a.8.8 0 0 1-.8.8H6.2a.8.8 0 0 1-.8-.8V9.9h1.8a4.9 4.9 0 0 0 9.6 0h1.8v7.9Zm-2.9-9.7a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0Z",
  L: "M6.5 8.8H3.6V21h2.9V8.8ZM5 7.4a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4ZM20.4 14.3c0-3.1-1.7-4.6-3.9-4.6-1.8 0-2.6 1-3 1.7V8.8h-2.9V21h2.9v-6.5c0-1.5.7-2.4 2-2.4s1.9.9 1.9 2.4V21h3v-6.7Z",
  Y: "M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26.5 26.5 0 0 0 2 12a26.5 26.5 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26.5 26.5 0 0 0 22 12a26.5 26.5 0 0 0-.4-4.8ZM10 15.2V8.8l5.2 3.2L10 15.2Z",
  T: "M16.6 3h-3v12.1a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.5a5.7 5.7 0 0 0-.8-.1 5.7 5.7 0 1 0 5.7 5.7V8.9a7.4 7.4 0 0 0 4.3 1.4v-3a4.4 4.4 0 0 1-4.4-4.3Z",
  W: "M12 2a10 10 0 0 0-8.7 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.7.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.4-3c-.3-.4 0-.5.1-.7l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5L9.4 7.5c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s1 2.5 1.1 2.7c.1.2 1.8 2.9 4.5 4 .6.3 1.1.4 1.5.5.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2 0-.1-.2-.2-.4-.3Z",
};

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <div className="footer__brand">
            <img
              className="footer__logo"
              src="/images/logo.png"
              alt="Alkhidmat Khawateen Trust Pakistan"
            />
            <p>
              A women-led welfare organisation providing relief, healthcare,
              education and economic empowerment to women and families across
              Pakistan since 2000.
            </p>
            <div className="footer__social">
              {socials.map((s) => (
                <a key={s.label} href={s.href} aria-label={s.label} target="_blank" rel="noreferrer">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d={socialIcons[s.short]} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {columns.map((col) => (
            <div className="footer__col" key={col.title}>
              <h2>{col.title}</h2>
              {col.links.map((l, i) => (
                <Link key={i} to={l.to}>
                  {l.label}
                </Link>
              ))}
            </div>
          ))}
        </div>

        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} {site.fullName}. All rights reserved.</span>
          <span>
            Helpline: <a className="footer__link" href={site.phoneHref}>{site.phone}</a> · <a className="footer__link" href={`mailto:${site.email}`}>{site.email}</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
