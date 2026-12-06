// Small building blocks for the CMS screens: icons, buttons, dialogs, notices.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const PATHS = {
  dashboard: "M4 13h7V4H4v9Zm0 7h7v-5H4v5Zm9 0h7v-9h-7v9Zm0-16v5h7V4h-7Z",
  pages: "M7 3h7l5 5v13H7V3Zm7 0v5h5M10 13h6M10 17h6",
  content: "M4 5h16M4 10h16M4 15h10M4 20h7",
  menu: "M4 6h16M4 12h16M4 18h16",
  media: "M4 5h16v14H4V5Zm3 10 3-4 3 3 2-2 3 3M9 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0",
  donations: "M12 21s-7-4.4-9.3-9A5.3 5.3 0 0 1 12 6.5 5.3 5.3 0 0 1 21.3 12C19 16.6 12 21 12 21Z",
  messages: "M4 5h16v11H8l-4 4V5Z",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10a7 7 0 0 1 14 0M17 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3",
  activity: "M3 12h4l3-8 4 16 3-8h4",
  account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0",
  logout: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  plus: "M12 5v14M5 12h14",
  trash: "M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  copy: "M8 8h12v12H8V8Zm-4 8V4h12",
  up: "m6 15 6-6 6 6",
  down: "m6 9 6 6 6-6",
  drag: "M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  undo: "M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3",
  redo: "m15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h3",
  desktop: "M3 4h18v12H3V4Zm6 16h6M12 16v4",
  tablet: "M6 3h12v18H6V3Zm5 15h2",
  mobile: "M8 2h8v20H8V2Zm3 17h2",
  history: "M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 3",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.4 7.4 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.4 7.4 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 5 5",
  close: "M6 6l12 12M18 6 6 18",
  check: "m5 12 5 5 9-10",
  chevron: "m9 6 6 6-6 6",
  image: "M4 5h16v14H4V5Zm3 10 3-4 3 3 2-2 3 3",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  layers: "m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5",
  grid: "M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3Z",
  back: "M15 6l-6 6 6 6",
  blog: "M5 4h10l4 4v12H5V4Zm3 6h8M8 14h8M8 18h5",
  tag: "M3 12V4h8l10 10-8 8L3 12Zm5-4.5a1 1 0 1 0 0 .01",
};

export function Icon({ name, size = 18, className = "" }) {
  return (
    <svg className={`ic ${className}`} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] || PATHS.content} />
    </svg>
  );
}

export function Spinner({ label = "Loading…" }) {
  return (
    <div className="c-loading" role="status">
      <span className="spinner" /> {label}
    </div>
  );
}

export function PageHead({ title, text, children, back }) {
  return (
    <header className="c-head">
      <div>
        {back}
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
      {children && <div className="c-head__actions">{children}</div>}
    </header>
  );
}

export function Notice({ kind = "info", children, action }) {
  if (!children) return null;
  return (
    <div className={`c-notice c-notice--${kind}`} role={kind === "error" ? "alert" : "status"}>
      <span>{children}</span>
      {action}
    </div>
  );
}

/** Dialog: focus moves in, Escape closes, the page behind does not scroll. */
export function Modal({ title, onClose, children, wide = false, footer }) {
  const box = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.activeElement;
    box.current?.focus();
    const onKey = (e) => e.key === "Escape" && close.current?.();
    document.addEventListener("keydown", onKey);
    document.body.classList.add("c-noscroll");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("c-noscroll");
      prev?.focus?.();
    };
  }, []);
  return createPortal(
    <div className="c-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`c-modal__box ${wide ? "is-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
        <div className="c-modal__head">
          <h2>{title}</h2>
          {onClose && (
            <button type="button" className="c-icon-btn" onClick={onClose} aria-label="Close">
              <Icon name="close" />
            </button>
          )}
        </div>
        <div className="c-modal__body">{children}</div>
        {footer && <div className="c-modal__foot">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

// ---- toasts and confirmations ----
const UiContext = createContext(null);

export function UiProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [ask, setAsk] = useState(null);
  const toast = useCallback((text, kind = "ok") => {
    const id = Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 7000 : 3500);
  }, []);
  const confirm = useCallback(
    (text, { yes = "Yes", danger = false, title = "Please confirm" } = {}) =>
      new Promise((resolve) => setAsk({ text, yes, danger, title, resolve })),
    []
  );
  const answer = (v) => {
    ask?.resolve(v);
    setAsk(null);
  };
  return (
    <UiContext.Provider value={{ toast, confirm }}>
      {children}
      <div className="c-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`c-toast c-toast--${t.kind}`}>
            <Icon name={t.kind === "error" ? "close" : "check"} size={16} /> {t.text}
          </div>
        ))}
      </div>
      {ask && (
        <Modal
          title={ask.title}
          onClose={() => answer(false)}
          footer={
            <>
              <button type="button" className="btn btn--ghost" onClick={() => answer(false)}>Cancel</button>
              <button type="button" className={`btn ${ask.danger ? "c-btn-danger" : "btn--primary"}`} onClick={() => answer(true)} autoFocus>{ask.yes}</button>
            </>
          }
        >
          <p>{ask.text}</p>
        </Modal>
      )}
    </UiContext.Provider>
  );
}

export const useUi = () => useContext(UiContext);

export const when = (iso) => {
  if (!iso) return "—";
  const d = new Date(String(iso).replace(" ", "T") + (String(iso).endsWith("Z") ? "" : "Z"));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};
