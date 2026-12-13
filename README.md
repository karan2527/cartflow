# CartFlow

A full-stack MERN e-commerce platform: a customer storefront, an admin panel, and a REST API, built as three separate apps.

![Node](https://img.shields.io/badge/Node.js-20.19%2B-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Razorpay](https://img.shields.io/badge/Payments-Razorpay-0C2451?logo=razorpay&logoColor=white)

<p align="center">
  <img src="docs/images/store-home-dark.jpg" alt="CartFlow storefront, dark theme" width="49%">
  <img src="docs/images/admin-dashboard-dark.jpg" alt="CartFlow admin dashboard, dark theme" width="49%">
</p>

---

## Contents

- [Overview](#overview)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Run locally](#run-locally)
- [Environment variables](#environment-variables)
- [API overview](#api-overview)
- [Deployment notes](#deployment-notes)
- [Screenshots](#screenshots)
- [Roadmap](#roadmap)
- [Author](#author)

---

## Overview

- **Storefront** (`Frontend/`): customers browse, search, filter, add to cart or wishlist, apply coupons, pay with Razorpay and track their orders.
- **Admin panel** (`Admin/`): admins manage products, categories, brands, colours, coupons, blogs, orders, enquiries and users, with a sales dashboard.
- **Backend API** (`Backend/`): Express + MongoDB REST API that owns all business rules: prices, stock, totals, payments and permissions.
- **One rule throughout:** the server never trusts the browser. Prices, totals, stock and payment status are always worked out on the backend.

---

## Features

**Customers**
- Register, log in, reset password by email, manage profile
- Product listing with search, category/brand/price filters, sorting and pagination
- Product page with image zoom, colour choice, stock status and ratings
- Cart (add, update quantity, remove) and wishlist
- Coupons, checkout with Razorpay, order confirmation email
- Order history, order details, cancel an order before it ships
- Reviews only from customers who actually bought the product
- Blogs and contact form
- Dark (default) and light theme, responsive on phone, tablet and desktop

**Admins**
- Dashboard with income and sales charts and recent orders
- Products with rich-text description, colours and image upload (Cloudinary)
- Categories, brands, colours, blog categories, coupons
- Orders: view details, update status, track refunds
- Customers: block/unblock, promote to admin
- Enquiries from the contact form
- Dark/light theme, no animations (built for speed)

**Security and reliability**
- Prices, totals, stock and payment status calculated on the server, never taken from the browser
- Razorpay signature check on payment, plus a signed webhook as a backup
- Order fulfilment runs once only, inside a MongoDB transaction (no double stock cut on duplicate callbacks)
- If an item sells out during payment, the order is flagged for a full refund instead of being lost
- Short-lived JWT access tokens plus rotating refresh tokens in an httpOnly cookie
- Rate limiting (stricter on login/register/reset), Helmet headers, CORS allow-list
- Field allow-lists against mass assignment, and a NoSQL-injection guard on input
- Rich text sanitised on the server, uploaded images verified as real images
- Central error handler with consistent JSON errors

---

## Tech stack

| Layer | Technologies |
| --- | --- |
| Storefront | React 18, Redux Toolkit, React Router 6, Bootstrap 5, Formik + Yup, Axios, React Toastify |
| Admin | React 18, Ant Design 5, @ant-design/plots, Redux Toolkit, React Quill, React Dropzone |
| Backend | Node.js, Express 4, Mongoose, JWT, bcrypt, Multer + Sharp, Nodemailer |
| Database | MongoDB Atlas (or any replica set, for transactions) |
| Services | Razorpay (payments), Cloudinary (images), Gmail SMTP (emails) |

---

## Architecture

> On GitHub you can **zoom and drag** this diagram using the controls in its corner.

```mermaid
flowchart LR
    subgraph Clients["Clients (browser)"]
        SF["Storefront<br/>React + Redux<br/>:3000"]
        AD["Admin panel<br/>React + Ant Design<br/>:3001"]
    end

    subgraph API["Backend API (Express, :5000)"]
        direction TB
        MW["Middleware<br/>Helmet, CORS, rate limit,<br/>NoSQL-injection guard"]
        AUTH["Auth middleware<br/>JWT + isAdmin"]
        RT["Routes<br/>/api/user, /product, /blog,<br/>/coupon, /upload, ..."]
        CT["Controllers"]
        SV["Services<br/>order, coupon, email"]
        MO["Mongoose models"]
        EH["Central error handler"]
        MW --> AUTH --> RT --> CT --> SV --> MO
        CT -. errors .-> EH
    end

    DB[("MongoDB")]
    RZ["Razorpay<br/>payments"]
    CL["Cloudinary<br/>images"]
    ML["Gmail SMTP<br/>emails"]

    SF -- "REST + JWT" --> MW
    AD -- "REST + JWT (admin)" --> MW
    MO --> DB
    SV --> RZ
    CT --> CL
    SV --> ML
    RZ -- "webhook /api/payment/webhook" --> API
```

**Checkout flow**

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant S as Storefront
    participant B as Backend API
    participant R as Razorpay
    participant D as MongoDB

    C->>S: Click "Place order"
    S->>B: POST /api/user/order/checkout
    B->>D: Load cart, real prices, stock, coupon
    B->>D: Save pending order
    B->>R: Create Razorpay order for the server-side total
    R-->>B: razorpay order id
    B-->>S: order id + amount
    S->>R: Open Razorpay popup
    C->>R: Pay
    R-->>S: payment id + signature
    S->>B: POST /api/user/order/paymentVerification
    B->>B: Verify HMAC signature
    B->>D: Fulfil once in a transaction (mark paid, reduce stock, clear cart)
    B-->>S: Order confirmed
    B--)C: Confirmation email
    R--)B: Webhook /api/payment/webhook (same fulfil, runs once)
```

---

## Project structure

```
cartflow/
|-- Backend/            Express REST API
|   |-- config/         DB connection, JWT helpers
|   |-- controller/     Request handlers
|   |-- middlewares/    Auth, errors, security, uploads
|   |-- models/         Mongoose schemas
|   |-- routes/         API routes
|   |-- services/       Order, coupon and email logic
|   |-- utils/          Shared helpers (errors, queries, sanitising)
|   `-- index.js        App entry point
|-- docs/images/        README screenshots
|-- Frontend/           Customer storefront (React)
|   `-- src/            components, pages, features (Redux slices), utils
|-- Admin/              Admin panel (React + Ant Design)
|   `-- src/            components, pages, features, context, styles
`-- README.md
```

---

## Run locally

### 1. Prerequisites

- **Node.js 20.19 or newer** and npm (required by Mongoose 9)
- **MongoDB Atlas** (the free tier works). Checkout uses transactions, which need a replica set; a plain local `mongod` will not complete payments.
- **Razorpay test keys** for checkout
- Optional: a Cloudinary account (product images) and a Gmail app password (emails)

### 2. Clone

```bash
git clone https://github.com/karan2527/cartflow.git
cd cartflow
```

### 3. Install dependencies (once per app)

Each app has its own `package.json`, so install them separately:

```bash
cd Backend
npm install
cd ..
```

```bash
cd Frontend
npm install
cd ..
```

```bash
cd Admin
npm install
cd ..
```

### 4. Add environment files

- **Backend:** copy `Backend/.env.example` to `Backend/.env` and fill in your values (see [Environment variables](#environment-variables)).
- **Frontend** and **Admin:** copy `.env.example` to `.env` in each folder. It sets `REACT_APP_API_URL=http://localhost:5000/api/`, and in Admin also `PORT=3001`.

### 5. Start the three apps

Use **three terminals**, one per app.

**Terminal 1: Backend** (http://localhost:5000)

```bash
cd Backend
npm start
```

For auto-restart while coding, use `npm run server` (nodemon).

**Terminal 2: Storefront** (http://localhost:3000)

```bash
cd Frontend
npm start
```

**Terminal 3: Admin panel** (http://localhost:3001)

```bash
cd Admin
npm start
```

Admin runs on **3001** because of `PORT=3001` in `Admin/.env`. Without that line, the app sees 3000 is taken and asks *"Would you like to run the app on another port instead?"*; press **Y**.

> The backend only accepts requests from `http://localhost:3000` and `http://localhost:3001` by default. If you use other ports, add them to `CORS_ORIGINS` in `Backend/.env`.

### 6. Create your first admin

1. Register a normal account on the storefront.
2. In MongoDB (Compass or `mongosh`), set that user's `role` to `"admin"`:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

3. Log in to the admin panel with that account. From then on you can promote other users from **Customers** in the admin panel.

There is deliberately no public "make me admin" endpoint: the first admin is set by someone who already has database access.

### 7. Test the payment webhook locally (optional)

Razorpay cannot reach `localhost`, so expose the backend with a tunnel such as ngrok:

```bash
ngrok http 5000
```

Then in Razorpay Dashboard > Webhooks add `https://<your-ngrok-id>.ngrok-free.app/api/payment/webhook`, pick the payment events, and put the same secret in `RAZORPAY_WEBHOOK_SECRET`. Without a webhook, checkout still works through the browser verification step.

### Quick reference

| App | Folder | Install | Start | URL |
| --- | --- | --- | --- | --- |
| Backend | `Backend/` | `npm install` | `npm start` | http://localhost:5000 |
| Storefront | `Frontend/` | `npm install` | `npm start` | http://localhost:3000 |
| Admin | `Admin/` | `npm install` | `npm start` | http://localhost:3001 |

Production build for either React app: `npm run build` (output in `build/`).

---

## Environment variables

**Backend (`Backend/.env`).** The full list with comments is in `Backend/.env.example`.

| Key | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URL` | Yes | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | Signs access tokens (long random string) |
| `REFRESH_TOKEN_SECRET` | Yes | Signs refresh tokens (a **different** long random string) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Yes, for checkout | Razorpay keys (test keys locally) |
| `PORT` | No | API port, default 5000 |
| `NODE_ENV` | No | `development` locally, `production` when deployed |
| `RAZORPAY_WEBHOOK_SECRET` | No | Secret for the Razorpay webhook |
| `CLOUD_NAME`, `API_KEY`, `SECRET_KEY` | For image upload | Cloudinary credentials |
| `MAIL_ID`, `MP` | For emails | Gmail address and app password |
| `CLIENT_URL` | For emails | Storefront URL, used in password-reset links |
| `CORS_ORIGINS` | No | Allowed browser origins, default `http://localhost:3000,http://localhost:3001` |
| `TRUST_PROXY` | No | `1` behind a proxy or load balancer |
| `AUTH_RATE_LIMIT`, `API_RATE_LIMIT` | No | Requests per 15 minutes per IP |

**Frontend / Admin (`.env`)**

| Key | App | Purpose |
| --- | --- | --- |
| `REACT_APP_API_URL` | Both | Backend base URL, e.g. `http://localhost:5000/api/` |
| `PORT` | Admin | Dev server port, `3001` |

> Never commit `.env` files. They are already in `.gitignore`.

---

## API overview

All routes are under `/api`.

| Route | What it handles | Access |
| --- | --- | --- |
| `/api/user` | Register, login, refresh, logout, profile, cart, wishlist, checkout, my orders; admin user and order management | Public / user / admin |
| `/api/product` | List (search, filter, sort, paginate), details, ratings; create/update/delete | Public read, admin write, user rating |
| `/api/category`, `/api/brand`, `/api/color` | Catalogue lookups | Public read, admin write |
| `/api/blog`, `/api/blogcategory` | Blogs and blog categories | Public read, admin write |
| `/api/coupon` | Coupon management (applied at checkout through `/api/user`) | Admin |
| `/api/enquiry` | Contact form | Public create, admin manage |
| `/api/upload` | Image upload and delete (Cloudinary) | Admin |
| `/api/payment/webhook` | Razorpay webhook | Razorpay signature |
| `/health` | Health check for hosting platforms | Public |

---

## Deployment notes

- Set `NODE_ENV=production`. Refresh cookies then become `Secure` and `SameSite=None` (needs HTTPS), and error stack traces are hidden.
- Set `CORS_ORIGINS` to your real storefront and admin URLs, and `CLIENT_URL` to the storefront URL.
- Set `TRUST_PROXY=1` on hosts behind a proxy (Render, Railway, Heroku and similar) so rate limiting sees real client IPs.
- Use Razorpay **live** keys and add the webhook URL `https://<api-domain>/api/payment/webhook`.
- Build each React app with `npm run build` and serve the `build/` folder (Netlify, Vercel or any static host) with `REACT_APP_API_URL` pointing at the deployed API.

---

## Screenshots

| Storefront (dark) | Storefront (light) |
| --- | --- |
| ![Storefront home, dark](docs/images/store-home-dark.jpg) | ![Product listing, light](docs/images/store-products-light.jpg) |

| Admin dashboard (dark) | Admin products (light) |
| --- | --- |
| ![Admin dashboard, dark](docs/images/admin-dashboard-dark.jpg) | ![Admin products, light](docs/images/admin-products-light.jpg) |

---

## Roadmap

- Automated tests in the repo with CI (GitHub Actions)
- Schema validation for request bodies (Joi or Zod)
- Refunds: orders flagged "Refund Pending" are refunded manually in Razorpay today; automate through the Razorpay refunds API
- Move both React apps from Create React App to Vite

---

## Author

**Kartik Shrimali**: [github.com/Kartik-Shrimali](https://github.com/Kartik-Shrimali)
