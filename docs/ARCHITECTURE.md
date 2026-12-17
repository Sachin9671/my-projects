# Repository Architecture

This repository uses a standardized open-source monorepo layout housing five web projects under `src/`.

## Directory Structure

```text
.github/
  ISSUE_TEMPLATE/
    bug_report.md
    feature_request.md
    config.yml
  PULL_REQUEST_TEMPLATE.md
  workflows/
    ci.yml
    pages.yml
.config/
  .editorconfig
  .prettierrc.json
  projects.json
docs/
  ARCHITECTURE.md
  DEPLOYMENT.md
  PROJECTS.md
  README.md
src/
  index.html
  bus-go/
  calculator/
  netflix-login/
  nio-ai/
  sports-club/
tests/
  repo-structure.test.mjs
  utf8-and-busgo.test.mjs
.gitignore
CHANGELOG.md
CODE_OF_CONDUCT.md
CONTRIBUTING.md
LICENSE
package.json
README.md
```

## Project Architecture Breakdown

### 1. `src/bus-go/` (React + Vite SPA)

`bus-go` is a single-page application built with React 18, React Router DOM 6, Tailwind CSS, and Framer Motion.

- `src/bus-go/index.html` — Vite HTML entry loading `/src/main.jsx`.
- `src/bus-go/src/App.jsx` — Client-side routing (`BrowserRouter` configured with `basename={import.meta.env.BASE_URL}` for subpath Pages deployment), protected routes, and shared layout (`Navbar`, `Footer`, `ToastContainer`).
- `src/bus-go/src/context/AppContext.jsx` — Application state for users, buses, routes, bookings, offers, notifications, and theme persistence via `localStorage`.
- `src/bus-go/src/data/index.js` — Generated fleet data (`INITIAL_BUSES`), 165+ regional routes (`INITIAL_ROUTES`), offers (`OFFERS`), meals, FAQs, and sample bookings.
- `src/bus-go/src/components/` — Modular UI grouped by domain: `booking/`, `bus/`, `layout/`, `map/`, `seat/`, `ticket/`, and `ui/`.
- `src/bus-go/src/pages/` — Route views (`Home`, `Search`, `RoutesDirectory`, `BusDetail`, `Booking`, `Ticket`, `Dashboard`, `Admin`, `Offers`, `Support`, `Notifications`, `Auth`, `LiveTrack`).
- `src/bus-go/src/utils/` — Currency formatting (`Rs.`), date/time helpers, promo calculation, QR parsing, and live-tracking link security (`liveShareSecurity.js`).
- `src/bus-go/public/images/meals/` and `src/bus-go/public/bus-icon.svg` — Static Vite `public/` assets copied automatically into `dist/` on build.
- `src/bus-go/tailwind.config.js` & `src/bus-go/postcss.config.js` — Tailwind CSS custom theme (`primary`, `brand`, `darkMode: 'class'`) and PostCSS build configuration.

> Note: Prebuilt `assets/` bundles are intentionally excluded from source control and generated on demand via `npm run build`.

### 2. Showcase Hub (`src/index.html`) & Static Single-File Web Apps

`src/index.html` serves as the unified Showcase Portal linking all five projects with technology filters. Each of the four static apps (`src/calculator`, `src/netflix-login`, `src/nio-ai`, `src/sports-club`) separates HTML (`index.html`), styling (`styles.css`), client logic (`app.js`), documentation (`README.md`), and a Windows launcher script (`Run_*.bat`), with `src/nio-ai/` also including its Flask API (`app.py` and `requirements.txt`).
