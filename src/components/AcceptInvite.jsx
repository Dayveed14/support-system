import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { applyBranding } from "../lib/tenant";
import { ArrowRight, AlertCircle } from "lucide-react";
import AuthShell from "./AuthShell";

const ROLE_LABEL = { admin: "an administrator", agent: "a support agent", requester: "a member" };

// Step 2: a new member opens their invite link, sets a name and password, and is signed in
export default function AcceptInvite({ token, onDone }) {
  const { acceptInvitation } = useAuth();
  const [invite, setInvite] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/auth/invitations/${token}`)
      .then((data) => { setInvite(data); applyBranding(data.organization); })
      .catch((err) => setLoadError(err.message));
  }, [token]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setError("");
    setBusy(true);
    const result = await acceptInvitation(token, name, password);
    setBusy(false);
    if (result.success) onDone();
    else setError(result.error);
  };

  return (
    <AuthShell organization={invite?.organization}>
      {loadError ? (
        <>
          <h1 className="login-title">This invitation can't be used</h1>
          <p className="login-subtitle">{loadError} Ask your administrator to send a new link.</p>
          <button className="login-btn" onClick={onDone}>Go to sign in</button>
        </>
      ) : !invite ? (
        <p className="login-subtitle">Checking your invitation…</p>
      ) : (
        <>
          <h1 className="login-title">Join {invite.organization.name}</h1>
          <p className="login-subtitle">You've been invited as {ROLE_LABEL[invite.role]}. Set up your account for <strong>{invite.email}</strong>.</p>
          <form onSubmit={handleSubmit}>
            <div className="login-field">
              <label className="login-label" htmlFor="name">Full name</label>
              <input id="name" className="login-input" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={100} required autoComplete="name" />
            </div>
            <div className="login-field">
              <label className="login-label" htmlFor="password">Password</label>
              <input id="password" className="login-input" type="password" placeholder="At least 8 characters" value={password}
                onChange={(e) => setPassword(e.target.value)} minLength={8} maxLength={72} required autoComplete="new-password" />
            </div>
            <div className="login-field">
              <label className="login-label" htmlFor="confirm">Confirm password</label>
              <input id="confirm" className="login-input" type="password" value={confirm}
                onChange={(e) => setConfirm(e.target.value)} minLength={8} maxLength={72} required autoComplete="new-password" />
            </div>
            {error && <div className="login-error" role="alert"><AlertCircle size={17} />{error}</div>}
            <button type="submit" className="login-btn" disabled={busy}>
              {busy ? "Setting up…" : "Create my account"}{!busy && <ArrowRight size={18} strokeWidth={2.4} />}
            </button>
          </form>
        </>
      )}
    </AuthShell>
  );
}
