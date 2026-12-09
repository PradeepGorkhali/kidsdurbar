# Kids Durbar — Full-Stack MERN E-Commerce Platform

Kids Durbar is a full-stack e-commerce storefront and admin dashboard for children's clothing, heirloom wooden toys, and lifestyle accessories, featuring Cash on Delivery (COD), PDF invoice generation, Firebase Authentication, MongoDB Atlas persistence, Cloudinary media storage, and a header **Install App** modal for mobile PWA installation and Android APK download.

## Project Structure

- `frontend/` — Standalone React + Vite + Tailwind CSS + Firebase Auth + Axios JSX application (`http://localhost:5173`)
- `backend/` — Standalone Node.js + Express + Mongoose + Firebase Admin + Multer + Cloudinary + PDFKit ES Module API (`http://localhost:5000`)

---

## Setup & Run Instructions

### 1. Configure Environment Variables

Copy the example env files and fill in your credentials:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

The frontend uses `VITE_FIREBASE_*` values from `frontend/.env` when provided; otherwise it falls back to the Firebase web configuration in `firebase-applet-config.json`. Restart the Vite dev server after changing frontend environment variables.

### 2. Run Backend (Terminal 1)

```bash
cd backend
npm install
npm run seed        # Optional: seeds initial categories, products, coupons, and shipping
npm run dev
# or: npm run start
```

Backend runs at `http://localhost:5000`.

Run `npm run seed` from `backend/` to add missing demo catalog, storefront, and admin records. The seed preserves existing records and uses clearly labeled demo customers and orders; demo orders appear in admin order and analytics views, so remove them before using the database for live sales.

### 3. Run Frontend (Terminal 2)

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

---

## Production Deployment

### Backend on Netlify

The root `netlify.toml` configures Netlify to build the API from `backend/` and route `/api/*` requests to its serverless function. Connect `PradeepGorkhali/kidsdurbar` to Netlify and let it use the committed configuration.

Add these environment variables in **Netlify → Site configuration → Environment variables**. Use real values only in Netlify’s settings; never commit `.env` files.

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `FRONTEND_URL` | Exact public cPanel origin, such as `https://kidsdurbar.com` |
| `FIREBASE_PROJECT_ID` | Firebase project ID |
| `FIREBASE_CLIENT_EMAIL` | Firebase service-account client email |
| `FIREBASE_PRIVATE_KEY` | Firebase service-account `private_key` value; preserve escaped `\n` sequences |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

Allow Netlify to reach MongoDB Atlas in the Atlas network access settings. Netlify Functions do not have a fixed outbound IP on the standard plan; if you allow `0.0.0.0/0`, use a dedicated database user with a strong password and minimum required privileges. Uploaded product images are stored in Cloudinary, not the temporary function filesystem.

After deployment, the API health endpoint is `https://YOUR-NETLIFY-SITE.netlify.app/api/health`.

### Frontend on cPanel

Build the frontend with the deployed API URL and upload the **contents** of `frontend/dist/` into the cPanel document root (commonly `public_html/`). The public `.htaccess` file provides React Router fallback routing.

In PowerShell:

```powershell
cd frontend
$env:VITE_API_URL = "https://YOUR-NETLIFY-SITE.netlify.app/api"
npm ci
npm run build
```

Set `VITE_FIREBASE_*` variables before building if the Firebase web configuration is not already supplied by `firebase-applet-config.json`. Vite embeds these values at build time, so rebuild after changing them. Set `FRONTEND_URL` in Netlify to the exact cPanel origin (scheme and domain, no trailing slash) so API CORS allows the storefront.

### Order Tracking, Invoices & Homepage Reviews

Customers can track an order from **Track Order** using the order number and checkout email. Admins can update the order status and tracking note from the Orders tab, and manage homepage Parent Reviews from the Hero tab. Invoice downloads include bordered sections for order and payment details.

---

## Mobile App & Android APK Installation

- Click **Install App** in the top navigation header to:
  1. **Install Instant Mobile Web App (PWA)** directly onto Android/iOS home screens.
  2. **Download the Android APK** from `/api/app/download-apk`. To distribute a release-signed Android binary via this route, build your Capacitor/TWA APK and place it at `backend/uploads/app/kids-durbar.apk`.

## Admin Role Setup

Customer signups always default to `role: "customer"`. To grant admin access to a Firebase-authenticated account, update that user's `role` field to `"admin"` directly in MongoDB (`users` collection).
