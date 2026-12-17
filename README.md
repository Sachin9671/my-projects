<div align="center">

<a href="https://sachin9671.github.io/my-projects/">
  <img src="./docs/images/hero-banner.svg" alt="My Projects — Web Applications Collection" width="100%" />
</a>

<br />

**A curated open-source showcase monorepo of five interactive frontend and full-stack UI web applications built by [Sachin Yadav](https://github.com/Sachin9671).**

<p>
  <a href="https://sachin9671.github.io/my-projects/">
    <img src="https://img.shields.io/badge/Launch_Showcase_Hub-0EA5E9?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Launch Showcase Hub" />
  </a>
  <a href="https://github.com/Sachin9671/my-projects/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/Sachin9671/my-projects/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI" alt="CI Status" />
  </a>
  <a href="https://github.com/Sachin9671/my-projects/actions/workflows/pages.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/Sachin9671/my-projects/pages.yml?branch=main&style=for-the-badge&logo=githubpages&logoColor=white&label=Pages" alt="Pages Deployment" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-38BDF8?style=for-the-badge&logo=opensourceinitiative&logoColor=white" alt="MIT License" />
  </a>
  <a href="./src/bus-go">
    <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 18" />
  </a>
  <a href="./src/bus-go">
    <img src="https://img.shields.io/badge/Vite-SPA-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  </a>
</p>

<p>
  <a href="#interactive-showcase"><strong>Showcase</strong></a> ·
  <a href="#projects-at-a-glance"><strong>Projects</strong></a> ·
  <a href="#featured-project-busgo"><strong>BusGo Spotlight</strong></a> ·
  <a href="#architecture--automation"><strong>Architecture</strong></a> ·
  <a href="#quick-start"><strong>Quick Start</strong></a> ·
  <a href="./docs/README.md"><strong>Documentation</strong></a>
</p>

</div>

---

## Interactive Showcase

Experience all five applications from one unified landing portal at **[sachin9671.github.io/my-projects](https://sachin9671.github.io/my-projects/)** (served from [`src/index.html`](./src/index.html) locally and on GitHub Pages):

<div align="center">
  <a href="https://sachin9671.github.io/my-projects/">
    <img src="./docs/images/showcase-preview.svg" alt="Visual Bento Preview of BusGo, PTU Sports Club, Nio AI, Netflix Login UI, and Calculator" width="100%" />
  </a>
</div>

> [!TIP]
> Visiting the root URL [`https://sachin9671.github.io/my-projects/`](https://sachin9671.github.io/my-projects/) opens the filterable Showcase Portal with one-click navigation into every project, or run `npm run serve` locally to launch it at `localhost`.

---

## Projects at a Glance

| # | Project | Stack | Highlights | Source | Live Demo |
|:-:|:--------|:------|:-----------|:------:|:---------:|
| 1 | **BusGo** | React 18, Vite, Tailwind CSS, Framer Motion | Bus booking SPA with 165+ routes, berth selector, UPI modal & QR e-tickets | [`src/bus-go/`](./src/bus-go) | [![Live](https://img.shields.io/badge/Live_Demo-0EA5E9?style=flat-square)](https://sachin9671.github.io/my-projects/bus-go/) |
| 2 | **PTU Sports Club** | HTML5, CSS3, Vanilla JS, `localStorage` | Searchable campus sports portal, clickable sport cards & Demo Fill login | [`src/sports-club/`](./src/sports-club) | [![Live](https://img.shields.io/badge/Live_Demo-F97316?style=flat-square)](https://sachin9671.github.io/my-projects/sports-club/) |
| 3 | **Nio - AI Assistant** | HTML5, CSS3, Canvas, Vanilla JS | Particle-mesh chat UI, prompt chips, Flask endpoint & offline demo mode | [`src/nio-ai/`](./src/nio-ai) | [![Live](https://img.shields.io/badge/Live_Demo-8B5CF6?style=flat-square)](https://sachin9671.github.io/my-projects/nio-ai/) |
| 4 | **Netflix Login Page** | HTML5, CSS3, Vanilla JS | Dark streaming Sign In / Create Account UI with password toggle & inline alerts | [`src/netflix-login/`](./src/netflix-login) | [![Live](https://img.shields.io/badge/Live_Demo-E11D48?style=flat-square)](https://sachin9671.github.io/my-projects/netflix-login/) |
| 5 | **Calculator** | HTML5, CSS3, Vanilla JS | Keyboard-enabled dark glassmorphism calculator with safe tokenizer parser | [`src/calculator/`](./src/calculator) | [![Live](https://img.shields.io/badge/Live_Demo-10B981?style=flat-square)](https://sachin9671.github.io/my-projects/calculator/) |

---

## Featured Project: BusGo

[`src/bus-go/`](./src/bus-go) is a multi-page **React 18 + Vite** bus reservation and tracking web application covering **165+ regional routes** across Delhi, Punjab, Haryana, and Himachal Pradesh.

| Area | Capabilities |
|:-----|:-------------|
| **Search & Discovery** | Filter buses by time slot, price range (`Rs.`), rating, and amenities; browse the full routes directory |
| **Seat & Add-On Booking** | Interactive lower/upper berth seat selector, meal add-ons, and extra luggage selection |
| **Checkout & E-Tickets** | Simulated UPI payment modal, QR-code ticket generation & scanning (`qrcode`, `jsqr`), and WhatsApp/SMS delivery logs |
| **Live Tracking & Security** | Interactive route map and token-protected family live-tracking links (`liveShareSecurity.js`) |
| **Subpath-Aware Routing** | Uses `basename={import.meta.env.BASE_URL}` in `BrowserRouter` so both `/` dev and `/my-projects/bus-go/` Pages deployments route accurately |

---

## Interactive Mini-Apps & Engineering Highlights

Expand any project below to inspect implementation details:

<details>
<summary><strong>PTU Sports Club</strong> — <code>src/sports-club/</code> (<code>index.html</code> · <code>styles.css</code> · <code>app.js</code> · <code>Run_PTU_Sports_Club.bat</code>)</summary>

- Multi-screen single-page portal (`Home`, `Register`, `Profile`, `About`, `Games`, `Contact`) for IKGPTU Main Campus, Kapurthala.
- Functional navbar search across sports and portal screens, active navigation highlighting, and clickable sport cards that pre-select that game on registration.
- Includes a one-click **Demo Fill** helper on login alongside `localStorage` persistence (`ptu_users`, `ptu_current`).

</details>

<details>
<summary><strong>Nio - AI Assistant</strong> — <code>src/nio-ai/</code> (<code>index.html</code> · <code>styles.css</code> · <code>app.js</code> · <code>app.py</code> · <code>requirements.txt</code>)</summary>

- Responsive Canvas particle network with dynamic resize handling and proximity edge lines.
- Includes starter prompt chips, timestamps, clear-chat controls, and a live connection indicator (`Offline Demo` vs `Flask Connected`).
- Includes a ready-to-run Flask API (`app.py`, `POST http://127.0.0.1:5000/ask`) supporting `OPENAI_API_KEY` or local smart replies, plus a 2-second offline demo fallback.

</details>

<details>
<summary><strong>Netflix Login Page</strong> — <code>src/netflix-login/</code> (<code>index.html</code> · <code>styles.css</code> · <code>app.js</code> · <code>Run_Netflix_Login.bat</code>)</summary>

- Dark cinematic backdrop with inline SVG branding (zero external image dependencies).
- Interactive **Sign In** / **Create Account** tabs, password **Show / Hide** toggle, and non-blocking inline status feedback replacing browser `alert()` dialogs.

</details>

<details>
<summary><strong>Calculator</strong> — <code>src/calculator/</code> (<code>index.html</code> · <code>styles.css</code> · <code>app.js</code> · <code>Run_Calculator.bat</code>)</summary>

- Custom tokenizer and two-pass arithmetic evaluator supporting `+`, `-`, `*`, `/`, `%`, decimals, and unary minus without using `eval()`.
- Full keyboard support (`0-9`, operators, `.`, `Enter`, `Backspace`, `Escape`/`C`), expression history line, and division-by-zero error guards.

</details>

---

## Architecture & Automation

```mermaid
flowchart LR
  subgraph SRC ["src/ (Unified Showcase + 5 Apps)"]
    HUB["src/index.html\nShowcase Hub"]
    BG["bus-go\nReact 18 + Vite"]
    SC["sports-club\nStatic SPA"]
    NA["nio-ai\nCanvas + Chat UI"]
    NF["netflix-login\nHTML5 + CSS3"]
    CA["calculator\nSafe Math Parser"]
  end

  subgraph CI ["GitHub Actions (.github/workflows/)"]
    TEST["ci.yml\nnode --test tests/*.test.mjs\nVite build check"]
    DEPLOY["pages.yml\nStage _site/ & deploy\nGitHub Pages"]
  end

  SRC --> TEST
  TEST --> DEPLOY
```

<details>
<summary><strong>Repository Layout</strong> — Standardized open-source structure</summary>

```text
.
├── .config/
│   ├── .editorconfig            # UTF-8, LF line endings, 2-space indentation
│   ├── .prettierrc.json         # Shared Prettier formatting rules
│   └── projects.json            # Machine-readable registry of all 5 apps & showcase URL
├── .github/
│   ├── ISSUE_TEMPLATE/          # Bug report & feature request forms
│   ├── PULL_REQUEST_TEMPLATE.md # PR review checklist
│   └── workflows/
│       ├── ci.yml               # Structure/UTF-8 tests + BusGo production build
│       └── pages.yml            # Multi-project + Showcase Portal GitHub Pages deploy
├── docs/
│   ├── images/                  # Custom SVG hero and Bento showcase assets
│   ├── README.md                # Documentation hub
│   ├── ARCHITECTURE.md          # Directory & internal module overview
│   ├── PROJECTS.md              # Detailed per-project guide
│   └── DEPLOYMENT.md            # Local run & CI/CD deployment guide
├── src/
│   ├── index.html               # Unified Showcase Portal landing page
│   ├── bus-go/                  # React 18 + Vite booking SPA (Tailwind, PostCSS, public/, .bat)
│   ├── calculator/              # Keyboard-ready safe arithmetic calculator (HTML/CSS/JS + .bat)
│   ├── netflix-login/           # Dark-mode Sign In / Sign Up UI (HTML/CSS/JS + .bat)
│   ├── nio-ai/                  # Canvas particle AI chat + Flask API (app.py, requirements.txt)
│   └── sports-club/             # IKGPTU Sports Club SPA (HTML/CSS/JS + .bat)
├── tests/
│   ├── repo-structure.test.mjs  # Enforces layout, Showcase Hub, router basename & safety checks
│   └── utf8-and-busgo.test.mjs  # Enforces clean UTF-8 (no BOM/mojibake) & Rs. formatting
├── .gitignore
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
├── package.json                 # Root workspace scripts (test, serve, dev:bus-go, build:bus-go)
└── README.md
```

</details>

---

## Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/Sachin9671/my-projects.git
cd my-projects
```

### 2. Run automated validation tests

Requires **Node.js 18+** (CI validates on Node.js 20):

```bash
npm test
```

### 3. Launch the Showcase Portal & static projects

```bash
npm run serve
# or open src/index.html or any src/<project>/index.html directly
```

### 4. Run or build BusGo (`src/bus-go`)

```bash
cd src/bus-go && npm install && cd ../..
npm run dev:bus-go
# Production bundle:
npm run build:bus-go
```

> [!NOTE]
> `src/nio-ai/` works immediately in **Offline Demo** mode; running your own Flask backend on `http://127.0.0.1:5000/ask` automatically switches it to **Flask Connected**.

---

## Documentation & Community

| Resource | Purpose |
|:---------|:--------|
| [Documentation Index](./docs/README.md) | Central hub for architecture, projects, and setup guides |
| [Architecture Overview](./docs/ARCHITECTURE.md) | Internal breakdown of `bus-go` modules and static project layout |
| [Projects Guide](./docs/PROJECTS.md) | Feature list and stack details for every app in `src/` |
| [Deployment Guide](./docs/DEPLOYMENT.md) | Vite build configuration and GitHub Pages workflow details |
| [Contributing Guide](./CONTRIBUTING.md) | Branch naming, coding standards, UTF-8 rules, and PR workflow |
| [Changelog](./CHANGELOG.md) | Versioned release history (`v1.0.0` to `v2.1.0`) |
| [Code of Conduct](./CODE_OF_CONDUCT.md) | Community standards for contributors |
| [MIT License](./LICENSE) | Open-source licensing terms |

---

<div align="center">

Built and maintained by **[Sachin Yadav (@Sachin9671)](https://github.com/Sachin9671)** · Licensed under the [MIT License](./LICENSE)

</div>
