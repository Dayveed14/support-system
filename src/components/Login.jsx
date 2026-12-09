import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { applyBranding, detectOrgSlug } from "../lib/tenant";
import { ArrowRight, AlertCircle } from "lucide-react";
import AuthShell from "./AuthShell";

export default function Login() {
  const { login, register } = useAuth();
  const [slug] = useState(detectOrgSlug);
  const [organization, setOrganization] = useState(null);
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Step 7: show the organization's own name, logo and colour on its sign-in page
  useEffect(() => {
    if (!slug) return;
    api(`/public/organizations/${slug}`)
      .then(({ organization: org }) => { setOrganization(org); applyBranding(org); })
      .catch(() => setOrganization(null));
  }, [slug]);

  const canRegister = Boolean(organization?.allowSelfSignup);
  const isRegister = mode === "register" && canRegister;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    const result = isRegister
      ? await register(organization.slug, name, email, password)
      : await login(email, password);
    setBusy(false);
    if (!result.success) setError(result.error);
  };

  const switchMode = () => {
    setMode(isRegister ? "login" : "register");
    setError("");
  };

  return (
    <AuthShell organization={organization}>
      <h1 className="login-title">{isRegister ? "Create your account" : "Sign in"}</h1>
      <p className="login-subtitle">
        {isRegister
          ? `Get help from the ${organization.name} support team.`
          : organization ? `Welcome back to ${organization.name} support.` : "Welcome back. Use the email your organization invited."}
      </p>

      <form onSubmit={handleSubmit}>
        {isRegister && (
          <div className="login-field">
            <label className="login-label" htmlFor="name">Full name</label>
            <input id="name" className="login-input" type="text" placeholder="Your full name"
              value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={100} required autoComplete="name" />
          </div>
        )}
        <div className="login-field">
          <label className="login-label" htmlFor="email">Work email</label>
          <input id="email" className="login-input" type="email" placeholder="you@company.com"
            value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
        </div>
        <div className="login-field">
          <label className="login-label" htmlFor="password">Password</label>
          <input id="password" className="login-input" type="password" placeholder={isRegister ? "At least 8 characters" : "Your password"}
            value={password} onChange={(event) => setPassword(event.target.value)} minLength={isRegister ? 8 : undefined}
            maxLength={72} required autoComplete={isRegister ? "new-password" : "current-password"} />
        </div>
        {error && <div className="login-error" role="alert"><AlertCircle size={17} />{error}</div>}
        <button type="submit" className="login-btn" disabled={busy}>
          {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
          {!busy && <ArrowRight size={18} strokeWidth={2.4} />}
        </button>
      </form>
      {canRegister ? (
        <p className="login-switch">
          {isRegister ? "Already have an account?" : "New here?"}{" "}
          <button type="button" onClick={switchMode}>{isRegister ? "Sign in" : "Create an account"}</button>
        </p>
      ) : (
        <p className="login-switch">New here? Ask your administrator for an invitation link.</p>
      )}
    </AuthShell>
  );
}
