import { Headset } from "lucide-react";
import "../styles/Login.css";

export function BrandMark({ organization, size = "login" }) {
  const cls = size === "login" ? "login-logo" : "sidebar-logo";
  return (
    <div className={cls}>
      {organization?.logoUrl
        ? <img src={organization.logoUrl} alt="" className={`${cls}-icon brand-logo-img`} />
        : <div className={`${cls}-icon`}><Headset size={size === "login" ? 22 : 20} strokeWidth={2.2} /></div>}
      <div className={`${cls}-text`}>{organization?.name || "SupportDesk"}</div>
    </div>
  );
}

const DEMO = [
  { who: "TB", title: "Card retained at Wuse 2 ATM", meta: "Card Services", status: "resolved", label: "Resolved" },
  { who: "AO", title: "Can't reach the payroll portal", meta: "IT Support", status: "pending", label: "Pending" },
  { who: "KE", title: "New staff laptop for Lagos office", meta: "Assets", status: "open", label: "Open" },
];

// Split layout used by sign-in and invitation pages
export default function AuthShell({ organization, children }) {
  const name = organization?.name;
  return (
    <div className="login-root">
      <aside className="login-brand" aria-hidden="true">
        <BrandMark organization={organization} />
        <h2 className="login-hero">Every request answered, on time.</h2>
        <p className="login-hero-sub">
          {name ? `${name} support: raise a request, follow its progress and hear back from the right team.` : "One place for your organization's support requests, from the first message to the fix."}
        </p>
        <div className="ticket-stack">
          {DEMO.map((t) => (
            <div className="demo-ticket" key={t.title}>
              <div className="demo-ticket-avatar">{t.who}</div>
              <div className="demo-ticket-body">
                <div className="demo-ticket-title">{t.title}</div>
                <div className="demo-ticket-meta">{t.meta}</div>
              </div>
              <span className={`badge badge-${t.status}`}>{t.label}</span>
            </div>
          ))}
        </div>
        <div className="login-brand-foot">Powered by SupportDesk</div>
      </aside>
      <main className="login-panel">
        <div className="login-card">
          <BrandMark organization={organization} />
          {children}
        </div>
      </main>
    </div>
  );
}
