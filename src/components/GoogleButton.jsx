import { useEffect, useRef, useState } from "react";
import { loadScript, useAuth } from "../lib/auth.jsx";
import { post } from "../lib/api.js";

const GIS = "https://accounts.google.com/gsi/client";

/**
 * Google's own "Continue with Google" button (Google Identity Services). Rendered only when the site has a
 * Google client ID. The ID token goes to the server, which checks it with Google before signing in.
 */
export default function GoogleButton({ text = "continue_with", onSuccess, onError }) {
  const { config, setUser } = useAuth();
  const clientId = config.googleClientId;
  const box = useRef(null);
  const handlers = useRef({ onSuccess, onError });
  handlers.current = { onSuccess, onError };
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!clientId) return;
    let gone = false;
    loadScript(GIS)
      .then(() => {
        const g = window.google?.accounts?.id;
        if (gone || !g || !box.current) return;
        g.initialize({
          client_id: clientId,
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
  }, [clientId, text, setUser]);

  if (!clientId) return null;
  return (
    <div className="g-btn" aria-busy={busy}>
      <div ref={box} className="g-btn__slot" />
      {busy && <p className="muted g-btn__note">Signing you in…</p>}
      {failed && <p className="muted g-btn__note">Google sign-in could not load. Use your email below instead.</p>}
    </div>
  );
}
