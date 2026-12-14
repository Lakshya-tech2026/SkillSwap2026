# SkillSwap — Peer Skill Exchange & Time-Credit Platform

> **Share Your Skills. Grow Together.**

SkillSwap is a responsive student-to-student skill exchange platform where students teach skills they know and learn skills they need using **time credits** instead of money. Every credit is tracked in a reconciled transaction ledger, bookings enforce real-time conflict and capacity rules, and all data persists across page refreshes via browser `localStorage`.

---

## Features

### 1. Demo Member Switching (No Sign-In Required)
- Instant switching between 5 pre-seeded demo members (**Aryan**, **Rahul**, **Priya**, **Aman**, **Sneha**), each starting with **10 time credits**.
- Switching members dynamically updates wallet balance, ledger transactions, learner bookings, mentor sessions, published offers, and notifications.
- Includes a **Reset Demo Data** control with confirmation modal to restore the initial demo state.

### 2. Dashboard
- Hero overview displaying the platform tagline, quick actions, and easy-to-edit Roll Number (`src/config/constants.js`).
- Live summary cards for Available Credits, Total Sessions, Upcoming Sessions, Skills Offered, and Skills Learned.
- **Recommended Skills** based on previously booked categories and top-rated offers.
- **Upcoming Session Calendar** & **Top Mentor Leaderboard**.

### 3. Skill Marketplace
- 14 realistic peer skill offers across 8 categories (*Programming, Web Development, AI & Machine Learning, Design, Communication, Business, Academics, Creative Skills*) and 3 difficulty levels (*Beginner, Intermediate, Advanced*).
- Real-time combined search (by skill title or mentor name), category filter, difficulty filter, and sorting (lowest cost, highest cost, highest rating).
- **Fully Booked** status detection with disabled booking button and helpful empty states.

### 4. Session Booking & Validation Engine
All booking, cancellation, completion, and rating logic lives in a centralized engine (`src/utils/skillSwapEngine.js`) enforcing:
- **Self-booking block**: Members cannot book their own skill offers.
- **Occupied slot block**: Each time slot accepts only one learner.
- **Past slot block**: Real-time `Date.now()` checks block past slots.
- **Maximum active bookings**: Learners cannot hold more than **3 active `Booked` sessions** at once.
- **Overlapping session block**: Prevents booking slots whose time intervals intersect an existing active session.
- **Insufficient credits block**: Deducts credits immediately and blocks bookings exceeding wallet balance.
- Generates unique Booking IDs (`BK-1001`, etc.) and Transaction IDs (`TXN-5001`, etc.).

### 5. Credit Wallet & Reconciled Ledger
- Live balance strictly reconciled as `Starting Credits (10) + Sum(Ledger Transactions)`.
- Tracks `Booking` (debit), `Refund` (credit), and `Earning` (credit) transactions with filter tabs and **CSV Ledger Export**.

### 6. My Sessions, 2-Hour Cancellation Rule & Ratings
- Separate sections for **Upcoming**, **Completed**, and **Cancelled** sessions.
- **2-hour cancellation rule**:
  - Cancelled **≥ 2 hours** before start: **100% credit refund**.
  - Cancelled **< 2 hours** before start: **50% credit refund, rounded down** (`Math.floor(cost * 0.5)`).
  - Releases the slot so other learners can book it.
- **One-time 1–5 star ratings** on completed sessions, automatically updating the offer's average rating.

### 7. Mentor Desk
- **Create Skill Offer** form with full validation (requires title, category, description, level, duration `30`/`60` mins, cost `1`–`5` credits, and at least one future time slot).
- **Manage Bookings** sorted by session start time.
- **Complete Session** action strictly enforced after session start time (`now > startTime`), transferring credits to the mentor's wallet with an `Earning` ledger entry. Cancelled sessions cannot be completed.

---

## Technologies Used
- **React 19** & **React Router v7**
- **Vite 6**
- **Tailwind CSS v4** (with Light & Dark Mode)
- **Lucide React** icons
- **Browser `localStorage`** for persistence
- **Vitest** for automated unit testing of business logic

---

## Installation & Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open the local URL printed in the terminal (default `http://localhost:5173`).

3. **Run automated unit tests:**
   ```bash
   npm test
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

---

## Editing the Roll Number
Open `src/config/constants.js` and update:
```js
export const ROLL_NUMBER = '[INSERT YOUR ROLL NUMBER]';
```

---

## Deploying to Vercel
This project includes `vercel.json` configured with SPA route rewrites so refreshing any page works seamlessly.

1. Push this repository to GitHub (or import the project folder using Vercel CLI).
2. In Vercel, click **Add New Project** → select the repository.
3. Keep the default Vite settings:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy** — the site opens publicly with no login required.

Or deploy directly via CLI:
```bash
npx vercel --prod
```

---

## AI Tools Used
- Built with **Antigravity** (Google Deepmind agentic coding assistant) for architecture design, React/Tailwind UI implementation, centralized ledger/booking validation logic, and automated Vitest + browser QA verification.
