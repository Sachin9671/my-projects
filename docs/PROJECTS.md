# Projects Guide

All five projects live inside `src/`.

| # | Project | Directory | Stack |
|---|---------|-----------|-------|
| 1 | **BusGo** | `src/bus-go/` | React 18, Vite, Tailwind CSS, Framer Motion |
| 2 | **PTU Sports Club** | `src/sports-club/` | HTML5, CSS3, Vanilla JS (`localStorage`) |
| 3 | **Netflix Login Page** | `src/netflix-login/` | HTML5, CSS3 |
| 4 | **Calculator** | `src/calculator/` | HTML5, CSS3, Vanilla JS |
| 5 | **Nio - AI Assistant** | `src/nio-ai/` | HTML5, CSS3, Canvas, Vanilla JS |

---

## 1. BusGo (`src/bus-go/`)

An online bus ticket booking management system covering 165+ regional corridors across Delhi, Punjab, Haryana, and Himachal Pradesh.

### Key Features
- Route search, filters (time slot, price range in `Rs.`, rating, amenities), and route directory
- Interactive lower/upper berth seat selector and extra luggage / meal add-ons
- Simulated UPI checkout modal, QR-code E-Ticket generation, and WhatsApp/SMS delivery logs
- Live route map and protected family live-tracking links
- Passenger dashboard, admin console, offers page, and support assistant

### Running Locally
```bash
cd src/bus-go
npm install
npm run dev
```

---

## 2. PTU Sports Club (`src/sports-club/`)

Registration, login, and athlete profile portal for IKGPTU Sports Club (`src/sports-club/index.html`).

### Key Features
- Multi-screen SPA navigation (`Home`, `Register`, `Profile`, `About`, `Games`, `Contact`) with active link highlight
- Functional navbar search, clickable sport cards that preselect registration, and a **Demo Fill** helper
- Client-side registration and authentication persisted in `localStorage` (`ptu_users`, `ptu_current`)
- Toast notifications and responsive dark-theme layout

---

## 3. Netflix Login Page (`src/netflix-login/`)

A responsive dark-mode sign-in UI inspired by Netflix (`src/netflix-login/index.html`).

### Key Features
- Cinematic dark sign-in card with inline SVG logo (zero external image dependencies)
- Interactive **Sign In** / **Create Account** mode tabs, password **Show / Hide** toggle, and inline status validation

---

## 4. Calculator (`src/calculator/`)

An interactive arithmetic calculator (`src/calculator/index.html`).

### Key Features
- Supports `+`, `-`, `*`, `/`, `%`, decimals, unary minus, clear (`C`), delete (`DEL`), and equals (`=`)
- Powered by a custom two-pass arithmetic tokenizer (no `eval()`) with full keyboard shortcuts
- High-contrast dark glassmorphism keypad with expression history and live scrollable display

---

## 5. Nio - AI Assistant (`src/nio-ai/`)

A futuristic AI chat interface with an animated HTML5 Canvas particle background (`src/nio-ai/index.html`).

### Key Features
- Responsive Canvas particle-mesh animation with dynamic resize handling
- Starter prompt chips, clear-chat controls, message timestamps, and live mode pill (`Offline Demo` / `Flask Connected`)
- Connects to a local Flask endpoint (`http://127.0.0.1:5000/ask`) when available, with built-in offline demo responses when the backend is not running
