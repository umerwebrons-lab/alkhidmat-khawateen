import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AuthShell, { Field, FormError, PasswordField, Tick } from "../components/AuthShell.jsx";
import { useAntiSpam } from "../components/AntiSpam.jsx";
import { useAuth } from "../lib/auth.jsx";
import { post } from "../lib/api.js";

export function ForgotPassword() {
  const [params] = useSearchParams();
  const spam = useAntiSpam();
  const [email, setEmail] = useState(params.get("email") || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!spam.ready) return setError("Please complete the security check.");
    setBusy(true);
    setError("");
    try {
      await post("auth/forgot.php", { email, ...spam.payload() });
      setSent(true);
    } catch (err) {
      setError(err.message);
      spam.reset();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Reset your password" intro="Enter the email you registered with and we will send you a link to choose a new password.">
      {sent ? (
        <Done title="Check your inbox">
          If an account uses <b>{email}</b>, a reset link is on its way. It works for one hour. Can't see it? Check your
          spam folder.
        </Done>
      ) : (
        <form onSubmit={submit} noValidate className="auth__form">
          <FormError>{error}</FormError>
          <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          {spam.fields}
          <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
      <p className="auth__switch">
        Remembered it? <Link className="text-link" to="/login">Back to log in</Link>
      </p>
    </AuthShell>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState({ text: "", field: null });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return setError({ text: "The two passwords don't match.", field: "confirm" });
    setBusy(true);
    setError({ text: "", field: null });
    try {
      const data = await post("auth/reset.php", { token, password });
      setUser(data.user);
      navigate("/account?reset=1", { replace: true });
    } catch (err) {
      setError({ text: err.message, field: err.field });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Choose a new password" intro="You will be logged in straight after.">
      {!token ? (
        <FormError>
          This link is incomplete. Please open the link from the email again, or <Link to="/forgot-password">ask for a new one</Link>.
        </FormError>
      ) : (
        <form onSubmit={submit} noValidate className="auth__form">
          <FormError>{!error.field && error.text}</FormError>
          <PasswordField
            label="New password"
            autoComplete="new-password"
            meter
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error.field === "password" ? error.text : ""}
          />
          <PasswordField
            label="Type it again"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={error.field === "confirm" ? error.text : ""}
          />
          <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save and log in"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

export function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const { setUser, status } = useAuth();
  const [state, setState] = useState({ phase: "working", text: "" });
  const tried = useRef(false); // the link works once; StrictMode runs effects twice in development

  useEffect(() => {
    if (status !== "ready" || tried.current) return;
    tried.current = true;
    if (!token) return setState({ phase: "error", text: "This link is incomplete. Please open the link from the email again." });
    post("auth/verify.php", { token })
      .then((data) => {
        setUser(data.user);
        setState({ phase: "done", text: "" });
      })
      .catch((err) => setState({ phase: "error", text: err.message }));
  }, [status, token, setUser]);

  return (
    <AuthShell title="Confirm your email">
      {state.phase === "working" && (
        <div className="auth__loading" aria-busy="true">
          <span className="spinner" /> Confirming…
        </div>
      )}
      {state.phase === "done" && (
        <Done title="Email confirmed. Thank you!">
          Any donations made with this address are now linked to your account.
          <Link className="btn btn--primary btn--block mt-16" to="/account">Go to my donations</Link>
        </Done>
      )}
      {state.phase === "error" && (
        <>
          <FormError>{state.text}</FormError>
          <Link className="btn btn--outline btn--block" to="/account">Go to my account</Link>
        </>
      )}
    </AuthShell>
  );
}

function Done({ title, children }) {
  return (
    <div className="auth__done" role="status">
      <span className="auth__done-ic">
        <Tick />
      </span>
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}
