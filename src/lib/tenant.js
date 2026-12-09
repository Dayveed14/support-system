// Step 7: which organization's sign-in page is this?
//  1. https://<slug>.<VITE_PLATFORM_DOMAIN>  (e.g. uba.supportdesk.com)
//  2. ?org=<slug>                             (works anywhere, e.g. on Vercel or localhost)
const PLATFORM_DOMAIN = (import.meta.env.VITE_PLATFORM_DOMAIN || "").toLowerCase();
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;

export function detectOrgSlug() {
  const host = window.location.hostname.toLowerCase();
  if (PLATFORM_DOMAIN && host.endsWith(`.${PLATFORM_DOMAIN}`)) {
    const sub = host.slice(0, -(PLATFORM_DOMAIN.length + 1));
    if (SLUG_RE.test(sub) && sub !== "www" && sub !== "app") return sub;
  }
  const param = new URLSearchParams(window.location.search).get("org");
  return param && SLUG_RE.test(param.toLowerCase()) ? param.toLowerCase() : null;
}

const DEFAULT_ACCENT = "#4338f5";

// Applies an organization's brand colour to the whole app through CSS variables
export function applyBranding(organization) {
  const root = document.documentElement.style;
  const color = /^#[0-9a-f]{6}$/i.test(organization?.primaryColor || "") ? organization.primaryColor : DEFAULT_ACCENT;
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  const lighten = (v) => Math.min(255, Math.round(v + (255 - v) * 0.18));
  root.setProperty("--accent", color);
  root.setProperty("--accent-hover", `rgb(${lighten(r)}, ${lighten(g)}, ${lighten(b)})`);
  root.setProperty("--accent-glow", `rgba(${r}, ${g}, ${b}, 0.2)`);
  document.title = organization?.name ? `${organization.name} · Support` : "SupportDesk";
}

export function inviteTokenFromPath() {
  const match = window.location.pathname.match(/^\/invite\/([A-Za-z0-9_-]{20,100})\/?$/);
  return match ? match[1] : null;
}
