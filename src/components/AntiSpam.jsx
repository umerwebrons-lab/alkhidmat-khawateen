import { useCallback, useEffect, useRef, useState } from "react";
import { loadScript, useAuth } from "../lib/auth.jsx";

const TURNSTILE = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/**
 * Anti-spam for public forms. The server checks all three layers:
 *  - a hidden "website" field that only bots fill in,
 *  - how long the form was open (`elapsedMs`), since bots submit instantly,
 *  - a Cloudflare Turnstile token, when the site has Turnstile keys.
 * Usage: const spam = useAntiSpam(); ... {spam.fields} ... post(url, { ...data, ...spam.payload() });
 * Start a submit with `if (!spam.check()) return;`: if Turnstile is still working it shows a notice, which goes
 * away by itself the moment the check passes.
 * Call spam.reset() after a failed submit: a Turnstile token works only once.
 */
export function useAntiSpam() {
  const { config } = useAuth();
  const siteKey = config.turnstileSiteKey;
  const started = useRef(Date.now());
  const honeypot = useRef(null);
  const [token, setToken] = useState("");
  const [round, setRound] = useState(0);
  const [asked, setAsked] = useState(false);
  const ready = !siteKey || !!token;
  const check = () => {
    setAsked(!ready);
    return ready;
  };

  const payload = useCallback(
    () => ({
      website: honeypot.current?.value || "",
      elapsedMs: Math.max(1, Date.now() - started.current),
      turnstile: token,
    }),
    [token]
  );
  const reset = useCallback(() => {
    setToken("");
    setRound((r) => r + 1);
  }, []);

  const fields = (
    <>
      {/* Bots fill in every field; people never see this one */}
      <div className="hp-field" aria-hidden="true">
        <label>
          Website
          <input ref={honeypot} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      {siteKey && <Turnstile key={`${siteKey}-${round}`} siteKey={siteKey} onToken={setToken} />}
      {asked && !ready && <p className="form-error mt-16" role="alert">Please complete the security check.</p>}
    </>
  );

  return { payload, reset, fields, ready, check };
}

function Turnstile({ siteKey, onToken }) {
  const box = useRef(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let id;
    let gone = false;
    loadScript(TURNSTILE)
      .then(() => {
        if (gone || !box.current || !window.turnstile) return;
        id = window.turnstile.render(box.current, {
          sitekey: siteKey,
          theme: "light",
          callback: (t) => onToken(t),
          "expired-callback": () => onToken(""),
          "error-callback": () => onToken(""),
        });
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      if (id !== undefined) window.turnstile?.remove(id);
    };
  }, [siteKey, onToken]);
  return (
    <div className="turnstile">
      <div ref={box} />
      {failed && (
        <p className="form-error" role="alert">
          The security check could not load. Please check your connection and reload the page.
        </p>
      )}
    </div>
  );
}
