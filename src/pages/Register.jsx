import { useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import AuthShell, { Divider, Field, FormError, PasswordField, safeNext } from "../components/AuthShell.jsx";
import GoogleButton, { hasGoogleButton } from "../components/GoogleButton.jsx";
import { useAntiSpam } from "../components/AntiSpam.jsx";
import { useAuth } from "../lib/auth.jsx";
import { post } from "../lib/api.js";

export default function Register() {
  const { user, setUser, config, status } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const navigate = useNavigate();
  const spam = useAntiSpam();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", acceptTerms: false });
  const [error, setError] = useState({ text: "", field: null });
  const [busy, setBusy] = useState(false);
  const welcome = next === "/account" ? "/account?welcome=1" : next;
  const justJoined = useRef(false); // new accounts land on the welcome message, not the plain redirect

  if (user) return <Navigate to={justJoined.current ? welcome : next} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const fieldError = (f) => (error.field === f ? error.text : "");

  const submit = async (e) => {
    e.preventDefault();
    if (status === "offline") return setError({ text: "This is a preview copy, so registering is switched off. Nothing was sent or saved.", field: null });
    if (!form.acceptTerms) return setError({ text: "Please agree to the terms to create your account.", field: "acceptTerms" });
    if (!spam.ready) return setError({ text: "Please complete the security check.", field: null });
    setBusy(true);
    setError({ text: "", field: null });
    try {
      const data = await post("auth/register.php", { ...form, ...spam.payload() });
      justJoined.current = true;
      setUser(data.user);
      navigate(welcome, { replace: true });
    } catch (err) {
      setError({ text: err.message, field: err.field });
      spam.reset();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your donor account"
      intro="Free, and takes a minute. Donations you have already made with the same email will appear once you confirm it."
    >
      <GoogleButton text="signup_with" onSuccess={() => navigate(next, { replace: true })} onError={(m) => setError({ text: m })} />
      {hasGoogleButton(config) && (
        <>
          <p className="auth__consent">Signing up with Google means you agree that we keep your name and email to record your donations and send receipts.</p>
          <Divider>or register with email</Divider>
        </>
      )}
      <form onSubmit={submit} noValidate className="auth__form">
        <FormError>{!["name", "email", "password", "acceptTerms"].includes(error.field) && error.text}</FormError>
        <Field label="Full name" autoComplete="name" required value={form.name} onChange={set("name")} error={fieldError("name")} />
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={set("email")}
          error={
            error.field === "email" && error.text.includes("already exists") ? (
              <>
                {error.text} <Link to={`/login?email=${encodeURIComponent(form.email)}`}>Log in</Link>
              </>
            ) : (
              fieldError("email")
            )
          }
        />
        <Field
          label="Phone (optional)"
          type="tel"
          autoComplete="tel"
          placeholder="+92 300 0000000"
          value={form.phone}
          onChange={set("phone")}
          hint="Only used if we need to reach you about a donation."
        />
        <PasswordField
          label="Create a password"
          autoComplete="new-password"
          required
          meter
          value={form.password}
          onChange={set("password")}
          error={fieldError("password")}
        />
        <label className={`check ${error.field === "acceptTerms" ? "has-error" : ""}`}>
          <input type="checkbox" checked={form.acceptTerms} onChange={set("acceptTerms")} />
          <span>
            I agree that Alkhidmat Khawateen may keep my details to record my donations and email me receipts. We never
            share them.
          </span>
        </label>
        {error.field === "acceptTerms" && <span className="fld__error">{error.text}</span>}
        {spam.fields}
        <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={busy}>
          {busy ? "Creating your account…" : "Create account"}
        </button>
      </form>
      <p className="auth__switch">
        Already registered? <Link className="text-link" to="/login">Log in</Link>
      </p>
    </AuthShell>
  );
}
