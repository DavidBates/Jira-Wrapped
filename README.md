<p align="center">
  <img src="public/ticket_ad.png" alt="Jira Wrapped: Your year deserves a demo." width="900" />
</p>

<h1 align="center">Jira Wrapped</h1>

<p align="center">
  An ephemeral, zero-storage <strong>Year-in-Review</strong> for Jira Cloud — connect via Atlassian OAuth 2.0 (or a Personal API Token) and unwrap your past year in tickets as an animated, music-backed 9-chapter story.
</p>

<p align="center">
  <a href="https://jira-wrapped.modernmagician.workers.dev"><strong>Try Live App &amp; Demo</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="https://lnkd.in/p/e_7bF5zF"><strong>Origin Story on LinkedIn</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="LICENSE"><strong>MIT License</strong></a>
</p>

---

## The Story Behind It

> *"need to make a 2026 wrapped but it's jira tickets"*

That started with a cheeky message from coworker **Paul Walko** and turned into a weekend build ([read the story on LinkedIn](https://lnkd.in/p/e_7bF5zF)). The goal was simple: make reviewing a year of Jira tickets feel as fun as Spotify Wrapped — without ever storing sensitive company or ticket data on a server.

## Highlights

* **9-Chapter Interactive Presentation:** Opens with *Year at a Glance* (`totalTickets`, assigned/reported/comment splits), builds through velocity, longest-open slow-burns, most-commented threads, monthly/weekday rhythms, project/priority breakdowns, and unlocked badges—saving your **Jira Persona** for the Chapter 8 reveal before the confetti **Summary Card** finale.
* **Typewriter Banter Interludes:** Playful, stat-aware commentary types out ahead of each reveal card with optional auto-advance and keyboard navigation (`ArrowLeft` / `ArrowRight` / `Space`).
* **17 Dynamic Jira Personas & 9 Badges:** Distinct outcomes tailored to builders, closers, incident commanders, PMs/triage leads, thread architects, and cross-project nomads.
* **Custom Soundtrack & Reaction SFX:** 8 lo-fi chillhop tracks matched to your persona, paired with alternating typing beds and synchronized reaction/confetti bursts (`whoa`, `wow`, `why`, `gasp`, `cheer`, `badge`, `finale`).
* **Built for High-Volume Boards:** Cursor-paginated via Jira Cloud's `/rest/api/3/search/jql` (`nextPageToken`) up to **25,000 tickets**, with `429 Retry-After` backoff and an **Include watched tickets** toggle for faster scans.
* **Export & Inspect:** Download a 1200&times;1480 **Summary Card PNG**, copy a plain-text recap, or filter all in-memory tickets in the **Ticket Explorer**.

## Privacy-First, Zero-Storage Architecture

* **No database & no disk storage:** Ticket payloads are streamed straight to your browser, analyzed strictly in memory, and vanish when you close the tab or click **Wipe & Sign Out**.
* **Stateless encrypted `HttpOnly` cookies:** Atlassian requires a `client_secret` for the initial OAuth 2.0 (3LO) token exchange, so a thin Cloudflare Worker handles that handshake and seals your short-lived credential with **AES-256-GCM** inside an `HttpOnly; SameSite=Lax` cookie (`2h` TTL). Nothing is written to `localStorage` or server logs.
* **Read-only scopes:** Requests only `read:jira-work`, `read:jira-user`, and `read:me`.

## Tech Stack

* **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Web Audio API & HTML5 Canvas
* **Edge Backend / Local Dev:** Cloudflare Workers (Static Assets) + shared Web-Standard handler ([`worker/app.ts`](worker/app.ts)) wrapped by Express 5 for local dev ([`server/index.ts`](server/index.ts))

---

## Quick Start (Local)

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` — you can test **Launch Interactive Demo** immediately, connect with a **Personal API Token**, or wire up Atlassian OAuth below.

## Free Deployment: Cloudflare Workers + GitHub Actions

This repo includes [`wrangler.jsonc`](wrangler.jsonc) and [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) to host both the static SPA and stateless `/api/*` Worker together on Cloudflare's free tier (`$0`, no cold-start sleep).

1. **Create a Cloudflare API Token:** In the Cloudflare dashboard &rarr; **My Profile &rarr; API Tokens &rarr; Create Token** using the **Edit Cloudflare Workers** template, and note your **Account ID**.
2. **Add GitHub Repository Secrets** (**Settings &rarr; Secrets and variables &rarr; Actions**):
   * `CLOUDFLARE_API_TOKEN`
   * `CLOUDFLARE_ACCOUNT_ID`
   * `ATLASSIAN_CLIENT_ID`
   * `ATLASSIAN_CLIENT_SECRET`
   * `SESSION_SECRET` (any random 32+ character string, e.g. `openssl rand -hex 32`)
3. **Push to `main`:** GitHub Actions runs `npm ci`, builds the SPA, deploys to `https://jira-wrapped.<your-subdomain>.workers.dev`, and uploads the Worker secrets.
4. **Configure Atlassian Developer Console (`OAuth 2.0 integration`):**
   * **Permissions:** Add Jira API (`read:jira-work`, `read:jira-user`) and User Identity API (`read:me`).
   * **Authorization &rarr; OAuth 2.0 (3LO):** Add `https://jira-wrapped.<your-subdomain>.workers.dev/api/auth/callback` (and `http://localhost:5173/api/auth/callback` for local dev).
   * **Distribution:** Switch to **Sharing** so any user can sign in, point **Privacy policy** to `/privacy` and **Terms of service** to `/terms`, and set **Stores personal data?** to **No**.

## Local Production Test (Node)

```bash
npm run build
npm start
```

## License

[MIT](LICENSE) &copy; 2026 [David Bates](https://social.magician.dev/?utmsrc=jira-wrapped-readme)
