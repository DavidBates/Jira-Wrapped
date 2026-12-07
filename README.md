# Jira Wrapped

An ephemeral, zero-storage **Jira Wrapped** presentation app. Connect via **Atlassian OAuth 2.0 (3LO)** or a **Personal API Token**, fetch all Jira Cloud tickets you were involved in over the past year, and step through an interactive 8-slide Year-in-Review.

## Privacy & Zero-Storage Design

* **No database & no disk storage:** Ticket payloads are fetched through a stateless API proxy and analyzed strictly in browser memory.
* **Stateless encrypted `HttpOnly` cookie:** OAuth access tokens (or session API tokens) are sealed with AES-256-GCM inside an ephemeral `HttpOnly` cookie scoped to your origin for up to 2 hours—never written to `localStorage` or server logs.
* **No caching:** `/api/*` responses include `Cache-Control: no-store`, and signing out sends `Clear-Site-Data`.

## Quick Start (Local)

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. You can immediately explore **Launch Interactive Demo** or connect with a Personal API Token.

## Free Deployment: Cloudflare Workers + GitHub Actions

This repo includes [`wrangler.jsonc`](wrangler.jsonc) and [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) to deploy both the React SPA (Static Assets) and the stateless `/api/*` Worker together on Cloudflare's free tier (`$0`, no cold-start sleep, unlimited static traffic).

1. **Create a Cloudflare API Token:** In the Cloudflare dashboard → **My Profile → API Tokens → Create Token** using the **Edit Cloudflare Workers** template. Note your **Account ID** from the Workers & Pages sidebar.
2. **Add GitHub Repository Secrets** (**Settings → Secrets and variables → Actions**):
   * `CLOUDFLARE_API_TOKEN`
   * `CLOUDFLARE_ACCOUNT_ID`
   * `ATLASSIAN_CLIENT_ID`
   * `ATLASSIAN_CLIENT_SECRET`
   * `SESSION_SECRET` (any random 32+ character string, e.g. `openssl rand -hex 32`)
3. **Push to `main`:** GitHub Actions runs `npm ci`, builds the SPA, deploys to `https://jira-wrapped.<your-subdomain>.workers.dev`, and uploads the Worker secrets automatically.
4. **Update Atlassian Developer Console (`Jira_Wrapped`):**
   * **Authorization → OAuth 2.0 (3LO) → Configure:** Add `https://jira-wrapped.<your-subdomain>.workers.dev/api/auth/callback` alongside `http://localhost:5173/api/auth/callback`.
   * **Distribution:** Switch to **Sharing** so anyone can sign in without adding emails. Point **Privacy policy** to `https://jira-wrapped.<your-subdomain>.workers.dev/privacy` and **Terms of service** to `https://jira-wrapped.<your-subdomain>.workers.dev/terms`, with **Stores personal data?** set to **No**.

## Local Production Test (Node)

```bash
npm run build
npm start
```
