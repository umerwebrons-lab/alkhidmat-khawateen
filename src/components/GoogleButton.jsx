import { useEffect, useRef, useState } from "react";
import { loadScript, useAuth } from "../lib/auth.jsx";
import { post } from "../lib/api.js";
import { DEMO } from "../lib/demo.js";

const GIS = "https://accounts.google.com/gsi/client";
const LABELS = { signin_with: "Sign in with Google", signup_with: "Sign up with Google", continue_with: "Continue with Google" };

/** Whether a Google button will be drawn (used to show the "or with email" divider). */
export const hasGoogleButton = (config) => !!config.googleClientId || DEMO;

/**
 * Google's own button (Google Identity Services), shown when the site has a Google client ID. The ID token
 * goes to the server, which checks it with Google before signing in. Preview copies without a client ID show
 * a stand-in so the layout can be reviewed; it signs nobody in and says so.
 */
export default function GoogleButton({ text = "continue_with", onSuccess, onError }) {
  const { config, setUser } = useAuth();
  const clientId = config.googleClientId;
  const box = useRef(null);
  const handlers = useRef({ onSuccess, onError });
  handlers.current = { onSuccess, onError };
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [explain, setExplain] = useState(false);

  useEffect(() => {
    if (!clientId) return;
    let gone = false;
    loadScript(GIS)
      .then(() => {
        const g = window.google?.accounts?.id;
        if (gone || !g || !box.current) return;
        g.initialize({
          client_id: clientId,
          nonce: config.googleNonce,
          ux_mode: "popup",
          callback: async ({ credential }) => {
            setBusy(true);
            try {
              const data = await post("auth/google.php", { credential });
              setUser(data.user);
              handlers.current.onSuccess?.(data.user);
            } catch (e) {
              handlers.current.onError?.(e.message);
            } finally {
              setBusy(false);
            }
          },
        });
        g.renderButton(box.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text,
          logo_alignment: "center",
          width: Math.min(400, box.current.offsetWidth || 320),
        });
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
    };
  }, [clientId, config.googleNonce, text, setUser]);

  if (!clientId) {
    if (!DEMO) return null;
    return (
      <div className="g-btn">
        <button type="button" className="g-btn__preview" onClick={() => setExplain(true)}>
          <GoogleMark />
          {LABELS[text] || LABELS.continue_with}
        </button>
        {explain && (
          <p className="muted g-btn__note" role="status">
            Google sign-in switches on once the site's Google client ID is added. Nothing was signed in.
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="g-btn" aria-busy={busy}>
      <div ref={box} className="g-btn__slot" />
      {busy && <p className="muted g-btn__note">Signing you in…</p>}
      {failed && <p className="muted g-btn__note">Google sign-in could not load. Use your email below instead.</p>}
    </div>
  );
}

const GoogleMark = () => (
  <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);
