# PizzaBurg — Mirpur-2 Web Storefront & Admin Panel

A full-stack restaurant ordering website and management dashboard built for **PizzaBurg (Mirpur-2 Branch, Dhaka, Bangladesh)**.

---

## Key Features

### Customer Storefront (`/`)
- **Brand & Branch Localization**: Tailored for PizzaBurg Mirpur-2 (`House 12/1, Block A, Avenue 1, Section 2, Mirpur, Dhaka`), featuring real opening hours (Sat–Thu `11:00 AM – 11:00 PM`, Fri `2:00 PM – 11:00 PM`), live Dhaka open/closed status badge, hotlines (`01404-461200` / `01908-327868`), embedded map, and Google Maps link.
- **Interactive Menu**:
  - Seeded with 6 categories (`Pizzas`, `Burgers`, `Set Menus & Platters`, `Combos`, `Sides & Wings`, `Drinks & Shakes`) and 17 signature PizzaBurg menu items priced in Bangladeshi Taka (`৳`).
  - Instant search, category filtering, quick filters (`Bestsellers`, `Spicy & Naga`, `৳300 & Under`), and price sorting.
  - Product customization modal for sizes/variants (e.g., `8" Regular`, `10" Medium`, `12" Large`) and optional add-ons/dips.
- **Unified Log In & Account Creation**:
  - Clicking **Log In** in the navbar lets customers **Log In** with their phone number or **Create Account** with their **Full Name** and **Phone Number** (plus optional delivery address and optional password).
  - Entering **Admin Credentials** in the **Log In** modal automatically authenticates and opens the **Admin Panel** (`/admin`).
  - Logged-in customers get saved checkout details, auto-filled delivery info, and a personal **My Account & Order History** view.
- **Cart, Promo Codes & Checkout**:
  - Persistent cart drawer supporting `Home Delivery`, `Pickup`, and `Dine-In`.
  - Live promo code validation (`BURGLOVE10` for 10% off ৳500+, `MIRPUR50` for ৳50 off ৳400+).
  - Free delivery progress tracker (configurable threshold in Admin Settings).
  - Server-side price and discount verification on checkout (`POST /api/orders`).
- **Live Order Tracker**: Customers receive an order code (e.g., `PB-1002`; sample `PB-1001` pre-seeded) to check live status (`pending` → `preparing` → `ready` → `completed`).

### Admin Panel (`/admin` or via Log In with Admin Credentials)
- **Dashboard Overview**: Total revenue, active kitchen orders, available vs. out-of-stock products, and recent orders table.
- **Products Management (Full CRUD)**:
  - Add, edit, and delete products with sizes/variants, optional add-ons, and menu badges (`Bestseller`, `Spicy`, `New`, `Chef Special`, `Halal`, etc.).
  - 1-click **In Stock / Out of Stock** and **Featured** toggles.
  - 3 ways to set product photos: file upload to the server (`/api/admin/upload` saved in `server/uploads/`), external URL, or built-in food gallery picker.
- **Categories Management**: Create, rename, and delete menu categories.
- **Orders Management**: Filter orders by status and advance orders through `pending` → `preparing` → `ready` → `completed` / `cancelled`.
- **Promo Codes**: Create percentage or fixed-`৳` discount codes, pause/activate, or delete them.
- **Store Settings & Security**: Edit store name, branch name, announcement banner, tagline, address, phones, hours, delivery fee, free delivery minimum, open/closed override, and update the manager password.

---

## Tech Stack

- **Frontend**: React 19, Vite 6, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js (v26+), Express 5, Multer (image uploads)
- **Database**: SQLite via Node's built-in `node:sqlite` (`DatabaseSync`) stored at `server/data/pizzaburg.db`
- **Auth**: Salted `scrypt` password hashing (`node:crypto`) + HTTP-only cookies & bearer/header session tokens

---

## Project Structure

```text
pizzaburg/
├── index.html                          # HTML shell & fonts
├── package.json                        # Scripts & dependencies
├── pnpm-workspace.yaml                 # Build script approvals for esbuild/tailwind
├── vite.config.js                      # Vite dev server & /api proxy
├── public/
│   └── images/                         # Bespoke food photography & drink SVGs
├── server/
│   ├── db.js                           # SQLite schema, migrations & seed data
│   ├── auth.js                         # scrypt hashing & admin/customer sessions
│   ├── index.js                        # Express REST API, uploads & SPA serving
│   ├── data/                           # Auto-created SQLite DB (pizzaburg.db)
│   └── uploads/                        # Uploaded product images from Admin Panel
└── src/
    ├── App.jsx                         # Root state, routing (/ & /admin) & auth sync
    ├── api.js                          # Frontend API client
    ├── index.css                       # Tailwind v4 styles
    ├── utils/format.js                 # BDT currency formatter, Dhaka hours & gallery
    └── components/
        ├── Navbar.jsx                  # Header with Log In / Account, Tracker & Cart
        ├── HeroSection.jsx             # Hero showcase & Mirpur-2 quick stats
        ├── Storefront.jsx              # Menu browsing, filters, map & footer
        ├── ProductModal.jsx            # Size/variant & add-on customizer
        ├── CartDrawer.jsx              # Cart, promo codes & 1-step checkout
        ├── OrderTrackerModal.jsx       # Live order status tracker
        ├── AuthModal.jsx               # Unified Log In & Create Account modal
        ├── CustomerAccountModal.jsx    # Customer profile & order history
        └── admin/
            ├── AdminLogin.jsx          # Direct /admin login view
            ├── AdminPanel.jsx          # Full admin dashboard & management tabs
            └── ProductFormModal.jsx    # Add/Edit product form with image uploader
```

---

## Prerequisites

- **Node.js v22.5+** (tested on **Node.js v26.15.0** — required for built-in `node:sqlite`)
- **pnpm** (or `npm`)

---

## How to Run Locally

1. **Navigate to the project directory**:
   ```bash
   cd ~/Desktop/Work/pizzaburg
   ```

2. **Install dependencies** (already installed, run again if moving to another machine):
   ```bash
   pnpm install
   ```

3. **Run in Production Mode** (builds frontend if needed and serves everything on one port):
   ```bash
   pnpm build
   pnpm start
   ```
   Open in your browser:
   - **Customer Storefront**: `http://localhost:3001`
   - **Admin Panel**: `http://localhost:3001/admin` (or click **Log In** on the storefront and enter Admin Credentials)

4. **Run in Development Mode** (hot-reloading Vite frontend + auto-reloading Express API):
   ```bash
   pnpm dev
   ```
   - Frontend dev server: `http://localhost:5173` (proxies `/api` and `/uploads` to `:3001`)

---

## Default Credentials & Sample Data

- **Admin Login** (works in both the storefront **Log In** modal and `/admin`):
  - **Email**: `admin@pizzaburg.bd`
  - **Password**: `pizzaburg123`
- **Sample Promo Codes**:
  - `BURGLOVE10` — 10% off orders of `৳500+`
  - `MIRPUR50` — `৳50` flat off orders of `৳400+`
- **Sample Order Code for Tracker**: `PB-1001`

---

## API Endpoints Summary

| Scope | Method & Path | Purpose |
| :--- | :--- | :--- |
| Public | `GET /api/store` | Store settings, categories, products, active promos |
| Public | `POST /api/promos/validate` | Validate promo code & compute discount |
| Public | `POST /api/orders` | Place order with server-side price verification |
| Public | `GET /api/orders/track/:code` | Track order progress by order code |
| Auth | `POST /api/auth/register` | Create customer account (name + phone) |
| Auth | `POST /api/auth/login` | Unified login (routes admin to `/admin`, others as customer) |
| Auth | `GET /api/auth/me` | Restore active admin or customer session |
| Auth | `POST /api/auth/logout` | Clear session cookies |
| Customer | `GET /api/customer/orders` | Fetch logged-in customer's order history |
| Customer | `PUT /api/customer/profile` | Update customer name & default delivery address |
| Admin | `GET /api/admin/overview` | Revenue, order & inventory KPIs |
| Admin | `GET/POST/PUT/PATCH/DELETE /api/admin/products...` | Product CRUD & stock/featured toggles |
| Admin | `POST /api/admin/upload` | Upload product image |
| Admin | `GET/POST/PUT/DELETE /api/admin/categories...` | Category management |
| Admin | `GET/PATCH /api/admin/orders...` | View orders & update status |
| Admin | `GET/POST/PUT/DELETE /api/admin/promos...` | Promo code management |
| Admin | `GET/PUT /api/admin/settings` | Update store configuration |
| Admin | `POST /api/admin/password` | Change admin password |
