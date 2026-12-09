# SupportDesk

A helpdesk any organization can use: banks, SMEs, government agencies. React/Vite frontend; the API lives in [support-system-backend](https://github.com/Dayveed14/support-system-backend).

## What's in the app

- **Platform Console** (platform owner): onboard organizations, suspend them, switch modules on per organization.
- **Branded sign-in** per organization: `https://your-app/?org=<slug>`, or `https://<slug>.<VITE_PLATFORM_DOMAIN>` with subdomains.
- **Invitations**: admins invite agents, requesters and other admins by link. Optional public self sign-up per organization.
- **Tickets**: per-organization numbering, categories that route to departments, internal staff notes, agents take or hand back tickets, requester replies reopen resolved tickets.
- **Settings**: organization profile and brand colour/logo, departments, categories, priorities with SLA targets.
- **Modules**: SLA watch, Reports, Integrations (API keys, signed webhooks).

## Run locally

1. Start the backend first (see its README): `npm run setup-db`, `npm run create-super-admin -- ...`, `npm run dev`.
2. Here:
   ```bash
   cp .env.example .env        # VITE_API_URL=http://localhost:4000/api
   npm install
   npm run dev
   ```
3. Sign in as the platform owner, create an organization, and open the invite link it gives you.

## Code layout

```
src/
  lib/api.js           single fetch helper (adds the token)
  lib/tenant.js        org slug from subdomain or ?org=, applies brand colour
  lib/format.js        dates, durations, useAction hook
  context/             AuthContext (user + organization + modules), OrgContext (categories, priorities, departments), TicketContext
  components/          pages: PlatformConsole, UsersPage, SettingsPage, ReportsPage, IntegrationsPage, dashboards, tickets
```

`vercel.json` already rewrites every path to `index.html`, so invite links (`/invite/<token>`) work on Vercel.
