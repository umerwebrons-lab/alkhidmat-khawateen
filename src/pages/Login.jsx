import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import AuthShell, { Divider, Field, FormError, PasswordField, safeNext } from "../components/AuthShell.jsx";
import GoogleButton, { hasGoogleButton } from "../components/GoogleButton.jsx";
import { useAntiSpam } from "../components/AntiSpam.jsx";
import { useAuth } from "../lib/auth.jsx";
import { post } from "../lib/api.js";

export default function Login() {
  const { user, setUser, config, status } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const navigate = useNavigate();
  const spam = useAntiSpam();
  const [form, setForm] = useState({ email: params.get("email") || "", password: "" });
  const [error, setError] = useState({ text: "", field: null });
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={next} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (status === "offline") return setError({ text: "This is a preview copy, so logging in is switched off. Nothing was sent.", field: null });
    if (!spam.ready) return setError({ text: "Please complete the security check.", field: null });
    setBusy(true);
    setError({ text: "", field: null });
    try {
      const data = await post("auth/login.php", { ...form, ...spam.payload() });
      setUser(data.user);
      navigate(next, { replace: true });
    } catch (err) {
      setError({ text: err.message, field: err.field });
      spam.reset();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" intro="Log in to see your donations and download your receipts.">
      <GoogleButton text="signin_with" onSuccess={() => navigate(next, { replace: true })} onError={(m) => setError({ text: m })} />
      {hasGoogleButton(config) && <Divider>or log in with email</Divider>}
      <form onSubmit={submit} noValidate className="auth__form">
        <FormError>{error.field !== "email" && error.field !== "password" && error.text}</FormError>
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={set("email")}
          error={error.field === "email" ? error.text : ""}
        />
        <PasswordField
          autoComplete="current-password"
          required
          value={form.password}
          onChange={set("password")}
          error={error.field === "password" ? error.text : ""}
        />
        <div className="auth__row">
          <Link className="text-link" to={`/forgot-password${form.email ? `?email=${encodeURIComponent(form.email)}` : ""}`}>
            Forgot password?
          </Link>
        </div>
        {spam.fields}
        <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={busy}>
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="auth__switch">
        New here? <Link className="text-link" to={`/register${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`}>Create a donor account</Link>
      </p>
    </AuthShell>
  );
}
