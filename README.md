# Loga ML

Premium website-services platform by **Loganathan M** ([loganathanm.in](https://loganathanm.in)).

## Architecture & Tech Stack

- **Frontend:** React 18, Vite 5, React Router 6, Tailwind CSS 3, Framer Motion, Recharts, Lucide Icons (`client/`)
- **Backend:** Express 4 on Node.js 20 (`server/`, Vercel serverless ready via `api/index.js`)
- **Auth & Database:** Firebase Authentication (custom claims `customer` | `developer` | `admin`) + Cloud Firestore + real-time `onSnapshot` listeners
- **Media & Private Deliverables:** Cloudinary signed direct uploads + 10-minute expiring private signed download URLs
- **Payments & Invoices:** Razorpay Checkout (server order creation, HMAC SHA256 verify, idempotent webhook) + `pdfkit` PDF invoices
- **Consultations & Emails:** Google Calendar API (Google Meet link generation) + EmailJS (browser contact + server REST API)

---

## Local Setup (Firebase Emulators)

### 1. Clean up legacy Phase 0 SQL folder (if present)
If you initialized the earlier MySQL Phase 0 files, remove the obsolete `server/src/db` directory:
```powershell
Remove-Item -Recurse -Force server\src\db
```

### 2. Install Dependencies
```powershell
npm run install:all
```

### 3. Configure Environment Variables
Copy both `.env.example` files and fill in your credentials:
```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

With `USE_EMULATORS=true` (`server/.env`) and `VITE_USE_EMULATORS=true` (`client/.env`), the app runs out-of-the-box on local Auth & Firestore emulators without needing live Firebase credentials first.

### 4. Start Emulators, Seed Firestore & Run App

**Option A — Single command (requires `firebase-tools` installed globally or in PATH):**
```powershell
npm run dev
```
Then in a second terminal, seed Firestore:
```powershell
npm run seed
```

**Option B — Separate terminals:**
- Terminal 1: `firebase emulators:start --only auth,firestore`
- Terminal 2: `npm run seed` then `npm run dev:server`
- Terminal 3: `npm run dev:client`

Open:
- Frontend: `http://localhost:5173`
- API Health: `http://localhost:5000/api/health`
- Firebase Emulator UI: `http://127.0.0.1:4000`

### 5. Bootstrap Your First Admin Account
1. Register an account via `/register` (e.g. `admin@loganathanm.in`).
2. Promote the account to `admin` (sets Firebase custom claim + updates `users/{uid}`):
   ```powershell
   npm run make-admin admin@loganathanm.in
   ```
3. Sign out and sign back in (or refresh token) to access `/admin`.

### 6. Run Firestore Security Rules Unit Tests
```powershell
npm run test:rules
```

---

## Environment Variables

### `server/.env`
| Variable | Purpose |
|---|---|
| `PORT` | Express server port (`5000`) |
| `SITE_URL` | Live canonical site URL (`https://book.loganathanm.in`) |
| `CLIENT_ORIGIN` | Allowed CORS origins (`https://book.loganathanm.in,http://localhost:5173`) |
| `VERCEL_DEPLOY_HOOK_URL` | Optional Vercel Deploy Hook URL to regenerate `sitemap.xml` on catalog edits |
| `USE_EMULATORS` | `true` for local Auth + Firestore emulators |
| `FIREBASE_PROJECT_ID` | Firebase project ID (`loga-ml-demo` locally) |
| `FIREBASE_SERVICE_ACCOUNT` | Production service account JSON or base64 string |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret (server only) |
| `ADMIN_EMAIL` | Admin alert email recipient |
| `RAZORPAY_KEY_ID` | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay secret key |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook signature secret |
| `EMAILJS_SERVICE_ID` / `PUBLIC_KEY` / `PRIVATE_KEY` | EmailJS REST API credentials |
| `EMAILJS_TEMPLATE_BOOKING` / `ORDER` / `STATUS` | EmailJS template IDs |
| `GOOGLE_CLIENT_ID` / `SECRET` / `REFRESH_TOKEN` | Google Calendar OAuth2 credentials |

### `client/.env`
| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Express API base URL (`http://localhost:5000/api` or `/api` on Vercel) |
| `VITE_USE_EMULATORS` | `true` for local Auth + Firestore emulators |
| `VITE_FIREBASE_*` | Firebase Web SDK config keys |
| `VITE_CLOUDINARY_CLOUD_NAME` | Public Cloudinary cloud name |
| `VITE_RAZORPAY_KEY_ID` | Razorpay public key ID |
| `VITE_EMAILJS_*` | Browser EmailJS contact form keys |

---

## Deployment (Firebase + Vercel)

1. Deploy Firestore security rules and composite indexes:
   ```powershell
   firebase deploy --only firestore:rules,firestore:indexes
   ```
2. Deploy to **Vercel** using the included [vercel.json](vercel.json) (serves `client/dist` and routes `/api/*` to Express serverless via `api/index.js`).
3. Set all `server/.env` and `client/.env` values in Vercel Environment Variables (`VITE_API_URL=/api`, `SITE_URL=https://book.loganathanm.in`, `CLIENT_ORIGIN=https://book.loganathanm.in`, `USE_EMULATORS=false`, `VITE_USE_EMULATORS=false`).
4. Add `book.loganathanm.in` following the checklist below.

---

## Domain Setup Checklist (`book.loganathanm.in`)

- **DNS (`loganathanm.in` provider):** Add a `CNAME` record for `book` pointing to the Vercel DNS target (typically `cname.vercel-dns.com`).
- **Vercel Domains:** Project → Settings → Domains → add `book.loganathanm.in` (SSL provisioning is automatic; no `www.` redirect needed on subdomain).
- **Vercel Deploy Hook (optional):** Project → Settings → Git → Deploy Hooks → create a hook and save it in `VERCEL_DEPLOY_HOOK_URL` so catalog edits or the Admin **"Rebuild sitemap"** button refresh `/sitemap.xml` automatically.
- **Firebase Authentication:** Firebase Console → Authentication → Settings → Authorized domains → add `book.loganathanm.in`.
- **Google Cloud OAuth (Meet / Calendar):** Authorized JavaScript origins → add `https://book.loganathanm.in`.
- **Razorpay Dashboard:** Set Website URL to `https://book.loganathanm.in` and Webhook URL to `https://book.loganathanm.in/api/webhooks/razorpay`.
- **EmailJS:** Add `https://book.loganathanm.in` under allowed origins if origin restrictions are enabled.

---

## Search Engine Submission & Sitemap

1. **Google Search Console:** Add a URL-prefix property for `https://book.loganathanm.in` (or reuse a Domain property for `loganathanm.in`), open **Sitemaps**, and submit `https://book.loganathanm.in/sitemap.xml`.
2. **Bing Webmaster Tools:** Import the verified property and sitemap directly from Google Search Console.
3. **URL Inspection & Indexing Check:** Run URL Inspection on `/`, `/services`, and `/packages` to confirm rendered HTML is indexed properly (if search bots render blank pages on dynamic routes, enable `vite-plugin-prerender` for public routes).
