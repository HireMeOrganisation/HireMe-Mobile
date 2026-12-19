# HireMe! — Mobile App (PWA)

<p align="left">
  <img src="src/assets/logo.png" alt="HireMe! app icon" width="140">
</p>

**HireMe! Mobile** is a mobile-first Progressive Web App (PWA) for **iOS** and **Android** built with **React 19 + TypeScript + Vite + Material UI v9**. It connects directly to any existing self-hosted [HireMe-Backend](https://github.com/HireMeOrganisation/HireMe-Backend) instance — with zero App Store review, zero Apple Developer Program fees, and zero native SDK dependencies.

**Hosted app:** [https://mobile.hireme.anims.club/](https://mobile.hireme.anims.club/) — open it on your phone to install. The GitHub Pages deployment at [https://hiremeorganisation.github.io/HireMe-Mobile/](https://hiremeorganisation.github.io/HireMe-Mobile/) serves the same PWA. It is linked from the [HireMe! landing page](https://hiremeorganisation.github.io/) and the Home page of the [web app](https://github.com/HireMeOrganisation/HireMe-Frontend).

---

## Features

- **Multi-Instance Support:** Connect to any HireMe! backend URL (`https://hireme.example.com`, `https://hireme.anims.club`, etc.), switch between saved instances, and get clear diagnostics for CORS or HTTPS mixed-content issues.
- **Full User Parity (Mobile-First Material UI):**
  - **Authentication:** Login (14-day extended sessions), Registration (invite-only aware), Password Reset, with automatic web handoff if an instance enforces hostname-bound Cloudflare Turnstile.
  - **Spaces:** Switch Spaces from the top bar bottom sheet, create new Spaces, manage Owner/Moderator access, and delete Spaces.
  - **CV Tracker & Quick Capture:** Searchable card list, status filter chips, tap-to-change status bottom sheet, **Quick Capture** from job URLs, camera/photo library screenshots, or PDF/TXT/ZIP files via Heavy/Workhorse AI, plus **Android Web Share Target** support.
  - **Personalized CVs:** Enqueue Two-Tier (`Heavy → Workhorse`), Heavy Only, or Workhorse Only CV generation, live Hangfire polling, mobile A4 HTML preview, Blueprint JSON inspector, and **Native Share / Download PDF**.
  - **Space Mailbox:** Unread badge on the bottom bar, copyable forwarding alias, manual IMAP sync, HTML/plain-text email reader, read/unread toggle, link email to CV application, and delete.
  - **Master Profile Editor & AI Chat:** Full structured profile editor (Basics, Candidate CV Photo camera/upload, multiple phone numbers, Experience, Education, Certifications, Skills, Projects, Languages, AI Style Guidance), **AI Profile Import**, and full-screen **Direct AI Profile Chat** with Undo & Save.
  - **Account Settings & Op Admin:** Avatar cropper, credential/password updates, Light/Dark/System themes, **English / German / Polish** i18n, plus Op-only User Management, App Configuration / AI slot testing, and Hangfire dashboard launcher.

---

## Installing on Your Phone (No App Store Needed)

### iPhone / iPad (iOS Safari)
1. Open [HireMe! Mobile](https://mobile.hireme.anims.club/) in **Safari**.
2. Tap the **Share** button at the bottom of Safari.
3. Tap **Add to Home Screen** → **Add**.
4. Launch **HireMe!** from your Home Screen in standalone full-screen mode.

### Android (Chrome / Edge / Brave)
1. Open [HireMe! Mobile](https://mobile.hireme.anims.club/) in **Chrome** (or Edge/Brave).
2. Tap **Install App** inside **More → Install on Phone** (or open the browser menu `⋮` → **Install app**).
3. Once installed, you can share job URLs directly from LinkedIn, Indeed, or your browser into **HireMe!** via Android's Share Sheet.

---

## Backend Compatibility Notes

HireMe! Mobile works out of the box with existing `HireMe-Backend` instances without backend changes:

- **CORS (`AllowedOrigins`):** Default `HireMe` Docker/Compose deployments leave `AllowedOrigins` unset, which allows requests from any origin. If your instance explicitly restricts `AllowedOrigins` in `appsettings.Production.json`, add your hosted mobile PWA origin (e.g. `https://mobile.hireme.anims.club`, or `https://hiremeorganisation.github.io` for the GitHub Pages deployment) to `AllowedOrigins`.
- **HTTPS:** When HireMe! Mobile is served over HTTPS (e.g. `https://mobile.hireme.anims.club`), browsers require your backend instance to also use HTTPS (such as HireMe's built-in Caddy `tls` profile or a reverse proxy).
- **Cloudflare Turnstile:** Login never requires Turnstile. If your instance enables Turnstile for registration or password resets, HireMe! Mobile opens your server's own page so Turnstile validates against your registered domain.

---

## Development

Prerequisites: **Node.js 22+** and **npm** (no Xcode or Android SDK required).

```bash
npm install
npm run dev
```

To test on a phone on the same Wi-Fi network, `npm run dev` binds to `--host` automatically.

### Production Build & Deployment

```bash
npm run build
npm run preview
```

To pre-configure a default backend API URL on first launch (users can still switch servers anytime):

```bash
VITE_DEFAULT_SERVER_URL=https://hireme.anims.club npm run build
```

The production PWA is hosted at [https://mobile.hireme.anims.club/](https://mobile.hireme.anims.club/). A GitHub Actions workflow (`.github/workflows/deploy-pages.yml`) also builds and publishes the PWA to **GitHub Pages** on pushes to `master`, at [https://hiremeorganisation.github.io/HireMe-Mobile/](https://hiremeorganisation.github.io/HireMe-Mobile/). For a fork, enable **Pages** with **Source: GitHub Actions** in the repository settings; the optional `VITE_DEFAULT_SERVER_URL` and `VITE_DEFAULT_SERVER_LABEL` repository variables pre-configure a default instance.

### Regenerating the Typed API Client

With `HireMe-Backend` running locally (`EnableSwagger: true` on `http://localhost:5176`):

```bash
npm run scaffold
```

---

## License

HireMe! Mobile is licensed under the **GNU Affero General Public License v3.0 only** (`AGPL-3.0-only`). See [LICENSE](LICENSE).
