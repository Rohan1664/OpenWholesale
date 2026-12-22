# OpenWholesale

A MERN-stack wholesale grocery marketplace for the 15 Days Dev Challenge 2026. This is a sanitized educational contribution project, not an operating business. All sample customers, addresses, statistics and tracking records are illustrative. Contact and payment details must be configured by the local operator. Do not use actual personal information or send real payments during the event.

## Existing modules

- Customer storefront: product catalog, categories, cart, wishlist, checkout, order history, invoices, reviews and feedback.
- Administration: product and inventory management, customers, delivery partners, orders, coupons, banners, reports, payments and page content.
- Delivery partner portal: assigned orders, status updates, payment collection and delivery history.
- Backend: Express REST API, MongoDB/Mongoose, JWT authentication and role-based authorization.
- Integrations: Cloudinary for media/documents; SMTP for notifications. Some workflows require these services.
- Frontend: React, Vite, Tailwind CSS, Redux, Zustand and bilingual UI.

## Local setup

Prerequisites: Node.js 20+ (22 recommended), npm and a local MongoDB instance or your own isolated development database.

1. Open the `backend` directory and run `npm ci`.
2. Copy `.env.example` to `.env`. Set `JWT_SECRET` to a unique random secret (for example, generate it with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`). Set your own MongoDB URI. Configure SMTP and Cloudinary only with test credentials if needed.
3. Start the API with `npm run dev`. Check `http://localhost:5000/health`.
4. In a second terminal open `frontend`, run `npm ci`, copy `.env.example` to `.env`, and run `npm run dev`. Open `http://localhost:5173`.
5. Register a synthetic test customer. To test admin features on your own disposable database, use MongoDB Compass or mongosh to change that test user's `role` to `admin` in the `users` collection, then sign in again. Do not grant this role on shared or production databases. Use the admin portal to create demo products and delivery accounts.

Copy command on Windows PowerShell: `Copy-Item .env.example .env`; on Linux/macOS: `cp .env.example .env`.

## Contribution ideas

See [CONTRIBUTING.md](CONTRIBUTING.md). Existing features are starting points, not a claim that every workflow is complete or production-ready.

## Privacy and release notes

- Use a fresh database and separate Cloudinary/SMTP accounts; the source archive does not include a live database or `.env` credentials.
- Do not copy production customer data, identity documents, payment records or backups. Use synthetic records only.
- Original branding, hard-coded personal contact details, sample person names, legacy deployment origin, and embedded logo assets have been replaced or removed. Git metadata was excluded from this distribution.
- Review the privacy/terms templates before any actual deployment. They are examples only.
- Source distribution does not establish permission to publish. The original backend package declares ISC; confirm the original rights holder's permission, attribution requirements, and the license for the complete project before making a public repository. No new license grant is made by this cleanup.
- Static source syntax checks are not a full integration or security audit.
