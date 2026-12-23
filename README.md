# SpaceEggz

Cloudflare Pages site for [spaceeggz.com](https://spaceeggz.com):

- `/` — AGENTBOX // 2027 Playbook Labs
- `/agentbox` and `/agentbox/*` — 301 redirects to `/`
- `/api/*` — Pages Functions for accounts and cloud-saved AgentBox progress (D1)

## Layout

```
public/                 Static assets
  index.html            AgentBox app
  styles/               AgentBox CSS
  js/                   AgentBox frontend
  favicon.*             SpaceEggz favicons
  _redirects            /agentbox → /
functions/              Cloudflare Pages Functions
migrations/0001_init.sql
wrangler.toml           Pages + D1 binding `DB`
```

## Prerequisites

- Node.js 20+
- Wrangler CLI (`npm install`)
- Cloudflare account with the existing D1 database:
  - name: `spaceeggz-agentbox-db`
  - id: `8a43f035-326f-4802-a240-c1d6e236fbf2`
  - binding: `DB`

## Local development

```bash
npm install
npx wrangler d1 migrations apply spaceeggz-agentbox-db --local
npx wrangler pages dev
```

`wrangler pages dev` serves `public/` and the Functions in `functions/`, using a local D1 database by default.

Open AgentBox at http://localhost:8788/. Old `/agentbox/` URLs redirect to `/`.

Guest progress stays in `localStorage`. Signed-in progress loads from D1 and debounce-syncs after changes.

## Apply the production D1 schema

```bash
npx wrangler d1 migrations apply spaceeggz-agentbox-db --remote
```

## Deploy to the `spaceeggz` Pages project

Connect this repository to the existing Cloudflare Pages project named `spaceeggz`, with:

- Build output directory: `public`
- D1 binding: `DB` → `spaceeggz-agentbox-db`

Or deploy from the CLI after authenticating Wrangler:

```bash
npx wrangler pages deploy public --project-name spaceeggz
```

Pages Functions in `functions/` are uploaded with that deploy. Confirm the `DB` binding is present on the Pages project before expecting register/login/progress APIs to work.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create account (`email`, `password`, `displayName`) |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Invalidate session |
| `GET` | `/api/auth/me` | Current user, or `{ "user": null }` when signed out |
| `GET` | `/api/progress` | Load cloud-saved AgentBox state |
| `PUT` | `/api/progress` | Save AgentBox state JSON |

Passwords are hashed with Web Crypto PBKDF2-SHA-256, a per-user random salt, and 100,000 iterations. Hosted Cloudflare Workers reject PBKDF2 above 100,000 iterations, even though `wrangler pages dev` does not enforce that cap. Sessions use `HttpOnly`, `SameSite=Lax` cookies (`Secure` on HTTPS) backed by hashed tokens in D1.

## Tests

```bash
npm test
npm run verify
```
