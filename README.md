# HouseHunt — Owner-First Rental Management Platform

HouseHunt is a full-stack, owner-first long-term rental platform built for Tier-2 Indian cities. It replaces unverified listings and cold-call spam with admin-moderated discovery, privacy-locked owner contact details, structured tenant screening, non-destructive `Available ↔ Rented` listing toggles, and conflict-free in-app visit scheduling.

---

## Core Engineering & Security Features

- **Privacy-Locked Owner Contacts (`canViewContact`):** Owner phone numbers and email addresses are stripped from public `GET /api/properties/:id` responses for guests and unapproved tenants, unlocking only after the owner accepts a tenant's inquiry.
- **Role-Hardened Registration & Auth:** Public registration enforces `z.enum(["tenant", "owner"])` via Zod, rejecting attempts to register as `admin` with `400 Bad Request`. Passwords are hashed with `bcryptjs` and authenticated using signed 7-day JWTs.
- **Non-Destructive `Available ↔ Rented` Toggle:** Owners can mark approved listings as `rented` via `PATCH /api/properties/:id/availability` (hiding them from public search) and restore them to `available` immediately without resetting `isApproved` or requiring re-approval.
- **Structured Tenant Screening & Cross-Owner Protection:** Tenant inquiries capture `tenantType` (`family` / `bachelor`), `occupantsCount`, `moveInDate`, `occupation`, and `message`, enforce duplicate active inquiry checks (`409`), and block cross-owner mutations (`403 Forbidden`).
- **Visit Scheduling with Double-Booking Prevention:** Supports structured time slots (`Morning (10 AM - 12 PM)`, `Afternoon (12 PM - 4 PM)`, `Evening (4 PM - 7 PM)`), owner rescheduling, tenant acceptance/decline (`PATCH /api/visits/:id/respond`), and `409 Conflict` guards preventing overlapping confirmed visits on the same date and slot.
- **Indian Localization (`₹` INR & `DD/MM/YYYY`):** Indian numbering system currency formatting (`formatINR`) alongside timezone-safe `DD/MM/YYYY` date formatting (`formatDateDDMMYYYY`) and a custom Warm Editorial `<DatePickerField />` component emitting ISO `YYYY-MM-DD` API payloads.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 7, Tailwind CSS 4, React Router 7, Axios, Lucide Icons, Framer Motion |
| **Backend** | Node.js (ESM), Express 5, Mongoose 9 (MongoDB), Zod 4, JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| **Media Storage** | Supabase Storage (`@supabase/supabase-js`) |
| **Testing** | Vitest 5 (`--pool=forks`), Supertest 7, `mongodb-memory-server` 11 |
| **Deployment** | Render (Node API) + Vercel (SPA with `vercel.json` rewrites) |

---

## Project Structure

```text
HOUSEHUNT/
├── client/my-react-app/
│   ├── src/
│   │   ├── components/       # Navbar, PropertyCard, DatePickerField, AdminRoute
│   │   ├── Context/          # AuthContext (JWT & user session state)
│   │   ├── pages/            # Home, Properties, PropertyDetail, Dashboard, MyListings, AddProperty, AdminDashboard, Login, Register
│   │   ├── utils/            # formatters.js (formatINR, formatDateDDMMYYYY)
│   │   ├── api.js            # Axios instance configured via VITE_API_URL
│   │   └── App.jsx
│   ├── vercel.json           # SPA catch-all rewrite to /index.html
│   └── vite.config.js        # Local /api proxy to http://localhost:3000
└── server/
    ├── config/               # jwt.js, supabase.js
    ├── controllers/          # authController, propertyController, adminController, favoriteController
    ├── middleware/           # auth.js (authenticate, optionalAuthenticate, authorize), validateObjectId.js
    ├── models/               # Mongoose schemas (User, Property, Inquiry, Visit, Favorite, Complaint)
    ├── routes/               # auth, properties, inquiries, visits, favorites, admin, complaints
    ├── tests/                # househunt.integration.test.js (6 end-to-end API security & workflow specs)
    ├── db.js
    └── index.js              # Exports createApp() & startServer()
```

---

## API Surface Overview

| Resource | Endpoints | Access |
| --- | --- | --- |
| **Health** | `GET /`, `GET /health` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login` | Public |
| **Properties** | `GET /api/properties`, `GET /api/properties/:id` | Public (`optionalAuthenticate` for contact unlock) |
| **Owner Listings** | `POST /api/properties`, `PUT /api/properties/:id`, `DELETE /api/properties/:id`, `GET /api/properties/my-listings`, `GET /api/properties/owner/stats`, `PATCH /api/properties/:id/availability` | Owner / Admin |
| **Inquiries** | `POST /api/inquiries` (Tenant), `GET /api/inquiries/my`, `PATCH /api/inquiries/:id` (Owner/Admin) | Authenticated |
| **Visits** | `POST /api/visits` (Tenant), `GET /api/visits/my`, `PATCH /api/visits/:id` (Owner/Admin), `PATCH /api/visits/:id/respond` (Tenant) | Authenticated |
| **Favorites** | `GET /api/favorites`, `POST /api/favorites/toggle/:propertyId` | Authenticated |
| **Admin** | `GET /api/admin/stats`, `GET /api/admin/users`, `GET /api/admin/properties`, `PATCH /api/admin/properties/:id/approve`, `DELETE /api/admin/users/:id` | Admin |

---

## Local Development Setup

### 1. Environment Variables

Create `server/.env` with your local or cloud credentials:

```env
PORT=3000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/househunt
JWT_SECRET=replace_with_a_strong_random_secret
CLIENT_URL=http://localhost:5173
SUPABASE_URL=https://<your-project-ref>.supabase.co
SUPABASE_KEY=<your-supabase-anon-or-service-key>
```

For production frontend builds (e.g., on Vercel), set `client/my-react-app/.env` to the backend origin **without** a trailing `/api` or `/`:

```env
VITE_API_URL=https://<your-render-service>.onrender.com
```

*(In local development, `VITE_API_URL` can be left unset — `vite.config.js` automatically proxies `/api/*` requests to `http://localhost:3000`.)*

---

### 2. Install Dependencies & Run Backend (`server/`)

```bash
cd server
npm install
npm run dev
```

- Runs `nodemon index.js` on `http://localhost:3000`.
- For production start: `npm start` (`node index.js`).

---

### 3. Install Dependencies & Run Frontend (`client/my-react-app/`)

```bash
cd client/my-react-app
npm install
npm run dev
```

- Runs Vite dev server on `http://localhost:5173`.
- Production build check: `npm run build`.
- Linter check: `npm run lint`.

---

## Automated Integration Testing

Backend API tests run in memory using **Vitest**, **Supertest**, and **`mongodb-memory-server`** (no external MongoDB connection required):

```bash
cd server
npm test
```

*(Executes `vitest run --pool=forks` against `tests/househunt.integration.test.js`.)*

### Covered Integration Scenarios
1. **Public Registration Role Security:** Rejects `role: "admin"` (`400`) and issues valid JWTs for `tenant` and `owner`.
2. **Admin Approval & Public Listing Visibility:** Unapproved properties return `404` publicly and remain excluded from search until admin approval.
3. **Owner Contact Privacy Lock (`canViewContact`):** Exposes owner `phone` and `email` only after the tenant's inquiry is `accepted`.
4. **Availability Toggle Without Losing Approval:** `rented` hides approved properties and restoring `available` makes them live immediately without re-approval.
5. **Cross-Owner Inquiry Authorization Protection:** Prevents Owner B from updating Owner A's inquiries (`403 Forbidden`).
6. **Visit Scheduling & Double-Booking Conflict Prevention:** Blocks confirming a second visit on the same property, date, and time slot (`409 Conflict`).
7. **Tenant Inquiry Withdrawal & Visit Cancellation Security:** Allows tenants to withdraw pending inquiries and cancel visits while enforcing `403` cross-tenant isolation and duplicate cancellation guards.

---

## Deployment & Maintenance

- **Supabase Keep-Alive Workflow:** Free-tier Supabase projects automatically pause after 7 days of inactivity; a lightweight GitHub Actions workflow (`.github/workflows/keep-supabase-alive.yml`) pings `/rest/v1/` every 3 days.
- Configure repository secrets `SUPABASE_URL` (e.g. `https://<ref>.supabase.co`) and `SUPABASE_ANON_KEY` under GitHub **Settings → Secrets and variables → Actions** to enable automated keep-alive pings.
- The workflow triggers on schedule (`0 9 */3 * *`) or manual dispatch, exiting non-zero only on connection failure (HTTP `000`) or server errors (`>= 500`).
