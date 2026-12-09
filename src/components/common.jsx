import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";

// Small shared pieces for the admin pages

export function Notice({ error, success }) {
  if (!error && !success) return null;
  return <div className={`notice ${error ? "error" : "success"}`} role={error ? "alert" : "status"}>{error || success}</div>;
}

// Shows a secret (invite link, API key, webhook secret) once, with a copy button
export function SecretBox({ label, value, onClose }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="secret-box">
      <div className="secret-box-label"><KeyRound size={17} />{label}</div>
      <div className="secret-box-row">
        <code>{value}</code>
        <button type="button" className="btn-primary btn-sm" onClick={copy}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Copied" : "Copy"}</button>
        {onClose && <button type="button" className="btn-secondary btn-sm" onClick={onClose}>Done</button>}
      </div>
    </div>
  );
}
