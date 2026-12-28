# StreetCraft Foods — Multi-Stall Business Management System

A production-ready, full-stack business operations platform built to manage **two independent modified street food vans / stalls** (selling Tea, Coffee, Snacks, Ice Creams, and Beverages) from one centralized system.

---

## Key Features

### 1. Strict Multi-Stall Isolation
- Every stall maintains its own **menu categories, products, prices, raw-material inventory, workers, orders, payments, and expenses** indexed by `stallId`.
- The **Owner** can switch seamlessly between **All Stalls Combined**, **Stall 1 Only**, and **Stall 2 Only**.
- **Workers** are strictly locked to their assigned stall in backend middleware and Socket.IO rooms.

### 2. Customer Ordering & Display Screens (Zero Login Required)
- **Shop Touchscreen Kiosk (`/kiosk/:stallSlug`):**
  - Walk-up **Welcome Cover Screen** ("Tap Anywhere to Order") with **35-second idle auto-reset** if a customer walks away.
  - After payment verification: **Animated Green Tick Mark**, compliment message, real **Estimated Preparation Time**, **Order Token**, **automatic thermal POS slip print**, and **3-second auto-return** to the menu.
- **Mobile QR Ordering (`/order/:stallSlug`):**
  - Unique printable QR code posters generated per stall (`Download PNG` / `Print`).
  - Delivers a digital token + real-time order progress tracker on the customer's phone (no printer popup).
- **Live Pickup "Ready TV" Display Board (`/display/:stallSlug`):**
  - Customer-facing display showing **Preparing** vs. **Ready for Pickup** tokens in real time with chime alerts.

### 3. Secure Payments & Atomic Token Generation
- **Razorpay Integration:** Prioritizes **UPI Scan & Pay QR (PhonePe, Google Pay, Paytm, BHIM)**, Cards, and Netbanking.
- **Zero-Trust Verification:** Prices are computed strictly on the backend; payments are verified via **HMAC-SHA256** signatures and **raw-body Razorpay Webhooks** with duplicate-event protection.
- **Atomic Daily IST Tokens:** Tokens (`S1-001`, `S2-001`) are generated only after server-side payment verification and reset daily at midnight IST.
- **Refund Tracking:** Owner can issue refunds directly from the Payments & Refunds ledger.

### 4. Real-Time Worker Terminal (`/worker/home`)
- Instant Socket.IO order notifications with muteable audio chimes.
- 1-tap order progression: `New -> Preparing -> Ready -> Completed`.
- Counter **Token Verifier** and stall-only order history.

### 5. Inventory, Expenses & Profit/Loss Analytics
- **Inventory:** Track stock (`kg`, `g`, `litre`, `ml`, `pcs`, `pack`), purchases (auto-logged as expenses), daily usage, wastage, and **Low-Stock Alerts**.
- **Expenses:** Track raw materials, snacks/ice cream purchases, rent, electricity, maintenance, and 1-click **Daily Worker Wages**.
- **Analytics & Reports:** Daily/Weekly/Monthly Recharts graphs, Stall 1 vs. Stall 2 comparison, Best-Selling Products, **Net Profit (`Verified Sales - Recorded Expenses`)**, **Download CSV**, and **Print/PDF**.

### 6. Authentication & Account Security
- JWT + `bcryptjs` password hashing with Role-Based Access Control (`owner` / `worker`).
- **Hold-to-Peek** password visibility toggle on login and worker management screens.
- **Owner-Only Email OTP Password Reset** via Nodemailer (workers must have passwords reset by the Owner).
- Optional `OWNER_SIGNUP_KEY` invite protection for additional owner registrations.

---

## Technology Stack

- **Frontend:** React.js (Vite), Tailwind CSS v4, React Router, Axios, Recharts, Lucide React, `qrcode.react`, `socket.io-client`
- **Backend:** Node.js, Express.js v5, Socket.IO, Helmet, Express Rate Limit, Morgan, Nodemailer
- **Database:** MongoDB Atlas + Mongoose v9
- **Payments:** Razorpay Node SDK + Webhooks

---

## Deployment Architecture
- **Database:** MongoDB Atlas (`ap-south-1` Mumbai)
- **Backend:** Render Web Service (`Root Directory: backend`, `Start Command: npm start`)
- **Frontend:** Vercel (`Root Directory: frontend`, Framework: `Vite`, `vercel.json` SPA rewrites)