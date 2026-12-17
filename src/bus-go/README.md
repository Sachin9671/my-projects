# 🚌 BusGo — Bus Booking Management System

A modern, fully responsive Bus Booking System built with **React 18 + Vite + Tailwind CSS + Framer Motion** (Frontend Only).  
No backend, no database, no Firebase — pure React with LocalStorage persistence.

---

## ▶ Quick Launch (Windows)

- **Run App**: Double-click **`Run_BusGo.bat`** to start the Vite dev server and open `http://localhost:5173` in your browser.
- **Install & Run**: Double-click **`Install_And_Run.bat`** to install (or repair) dependencies and launch BusGo in your browser.

---

## 🚀 Terminal Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🔑 Demo Login

| Role | Email | Password |
|------|-------|----------|
| **User** | `demo@busgo.com` | `demo123` |
| **Admin** | `admin@busgo.com` | `admin123` |

> Or register any email with password ≥ 6 characters.

---

## 📁 Project Structure

```
src/
├── components/
│   ├── bus/          # SearchForm, BusCard, FilterPanel
│   ├── seat/         # SeatSelector
│   ├── ticket/       # ETicket (with QR placeholder)
│   ├── ui/           # Toast, Modal, Skeleton, Pagination, StarRating
│   ├── layout/       # Navbar, Footer
│   └── ProtectedRoute.jsx
├── context/
│   └── AppContext.jsx # Global state (auth, bookings, theme, toasts)
├── data/
│   └── index.js      # All mock data (40 buses, operators, offers, etc.)
├── hooks/
│   └── index.js      # useLocalStorage, useBusSearch, useFilters, usePagination, useForm
├── pages/
│   ├── Home.jsx       # Landing page
│   ├── Search.jsx     # Search results + filters
│   ├── BusDetail.jsx  # Bus detail + seat selection
│   ├── Booking.jsx    # 4-step booking flow
│   ├── Ticket.jsx     # Standalone printable E-Ticket view
│   ├── Dashboard.jsx  # User dashboard
│   ├── Admin.jsx      # Admin panel
│   ├── Offers.jsx     # Promo codes & deals
│   ├── Support.jsx    # FAQ + contact + live chat
│   ├── Notifications.jsx
│   └── Auth.jsx       # Login + Register
├── utils/
│   └── index.js      # formatCurrency, calcTax, applyPromo, etc.
└── styles/
    └── globals.css    # Tailwind + custom classes
```

---

## 🎨 Promo Codes to Test

| Code | Discount |
|------|----------|
| `FIRST50` | 50% off (min Rs.200) |
| `STUDENT20` | 20% off (min Rs.300) |
| `FLAT100` | Rs.100 off (min Rs.500) |
| `WEEKEND15` | 15% off (min Rs.400) |
| `CASHBACK200` | Rs.200 off (min Rs.800) |
| `MONSOON30` | 30% off (min Rs.250) |
