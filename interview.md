# CartFlow: issues found and why each fix works

Short notes for interview prep. IDs match the audit doc ("CartFlow project audit and roadmap").
Status: **Fixed** = done in code, everything else = planned.

## How to talk about it (30-second version)

I audited a MERN e-commerce app before changing anything. The biggest problems were trust boundaries:
the server trusted the browser for prices and payment status, secrets lived in source code, and some
admin routes had no auth. My fixes follow one rule: **the server is the source of truth for money,
identity and permissions, and secrets live only in environment config.**

---

## Security

| ID | Issue | Why it happens | Fix and reasoning | Status |
| --- | --- | --- | --- | --- |
| S1 | Razorpay secret hardcoded in `paymentCtrl.js` | Keys pasted from the dashboard during development | Read keys from env in `config/razorpay.js`, fail fast at boot if missing, backend sends the public key ID to the frontend. Secrets in code end up in git history and every copy of the repo, so the old key must also be **rotated** | Fixed (rotation is manual) |
| S2 | Reset token returned in API response | Debug convenience left in | Send token only by email. Anyone can request a reset for any email, so returning the token = account takeover. Same reply for unknown emails (no user enumeration), token no longer logged, reset reply no longer returns the user/hash | Fixed |
| S3 | Register does `User.create(req.body)` | Mass assignment: every body field is saved | Whitelist fields (`firstname`, `lastname`, `email`, `mobile`, `password`). Otherwise a client can send `role: "admin"`. Also stopped returning the password hash from register | Fixed |
| S4 | `all-users` and `DELETE /user/:id` have no auth | Middleware forgotten on routes | Add `authMiddleware, isAdmin`. Authorization must be enforced per route on the server, not hidden in the UI. Admin panel's customer list now sends its token | Fixed |
| S5 | Payment amount, cart price and order total come from the client | Frontend computes totals and sends them | Compute totals from DB prices on the server. Never trust the client for anything that costs money. Cart stores the DB price; checkout re-prices the cart from current DB prices + server shipping fee; client amount ignored | Fixed |
| S6 | Payment "verification" just echoes input | Step left unimplemented | Verify Razorpay HMAC-SHA256 signature of `order_id|payment_id` with the secret; add webhook as source of truth; make it idempotent so duplicate callbacks don't double-create. HMAC-SHA256 check with `timingSafeEqual`, order looked up by Razorpay order id AND user (no IDOR), atomic pending to paid claim makes duplicate callbacks no-ops. Razorpay webhook (`payment.captured`, `order.paid`, `payment.failed`) verifies the raw-body HMAC and runs the same fulfilment, so a customer who closes the tab after paying still gets the order | Fixed |
| S7 | Password hashes and refresh tokens in responses | Whole user document returned / populated | `select: false` on sensitive fields + `toJSON` transform. Defense in depth: hashes shouldn't leave the DB. `select: false` on password, refresh/reset tokens + `toJSON` transform; order responses populate only name/email/mobile; `role` enum | Fixed |
| S8 | Access and refresh tokens share one secret | Same `JWT_SECRET` for both | Separate secrets (and a `type` claim) so a refresh token can't be used as an access token. `REFRESH_TOKEN_SECRET` + `type` claim (`access`/`refresh`); refresh verifies type, matches the stored token and rotates it; cookie HttpOnly, SameSite (Lax in dev, None+Secure in prod), same options on set and clear | Fixed |
| S9 | Auth middleware ignores `isBlocked` and deleted users | Only verifies signature | Reject if user missing or blocked; return 401/403. A valid signature isn't the same as a valid account. Middleware rejects deleted (401) and blocked (403) users; blocked users also can't log in | Fixed |
| S10 | Revenue analytics not admin-only | Missing `isAdmin` | Add `isAdmin` | Fixed |
| S11 | Enquiry list (PII) is public | GET routes left open | Protect GET routes with admin auth. Admin panel now sends its token | Fixed |
| S12 | Stored XSS via `dangerouslySetInnerHTML`, token in localStorage | Rich text rendered raw | Sanitize with DOMPurify; longer term keep tokens out of localStorage. XSS + localStorage token = session theft. Backend cleans descriptions on save with `sanitize-html` (Quill tags only); storefront renders through DOMPurify (`toSafeHtml`), blog previews use plain text. Token still in localStorage (moving it to memory + cookie is a bigger refactor) | Fixed |
| S13 | NoSQL operator injection in product filter | Query string turned straight into a Mongo filter | Allowlist filter keys and operators, enable `sanitizeFilter`. Filter built from an allowlist (brand, category, tags, color, price/totalrating ranges, sort, fields), escaped `q` title search, limit capped at 100. Plus a middleware rejecting any `$` key in body/query/params (stops `{"email": {"$ne": null}}` login tricks). Global `sanitizeFilter` not used: it would also neutralise our own intentional `$gte`/`$in` queries | Fixed |
| S14 | Change password doesn't ask for current password | Missing check | Require current password so a stolen session can't lock the owner out. Also min 8 chars on register/reset/change; `passwordChangedAt` makes tokens issued before the change invalid; other sessions logged out | Fixed |
| S15 | Stack traces sent to clients | Error handler always includes `stack` | Only in development. Stack traces leak internals. Controlled by `NODE_ENV` | Fixed |
| S16 | Open CORS, no helmet, no rate limit | Defaults never tightened | CORS allowlist, `helmet`, rate limit login/reset to stop brute force. `helmet`, CORS allowlist from `CORS_ORIGINS`, rate limits (10/15 min on login/register/reset, 300 on the API), 100kb body limit, `TRUST_PROXY` for hosting behind a proxy | Fixed |
| S17 | Status, stars, quantity accept any value | No validation layer | Joi/Zod validation middleware; enums in schema. Validated by hand where it matters (enquiry status enum, rating 1-5, cart/product quantity and price, coupon discount 1-100 and expiry, shipping info); a schema library (Joi/Zod) for every route is still to do | Partly fixed |
| S18 | Upload filter trusts client mimetype | Header is client-controlled | Check file signature (magic bytes). Multer memory storage, JPEG/PNG/WebP only, real format checked by decoding with sharp, resized to max 1200px and re-encoded as JPEG (drops hidden payloads and EXIF), buffers streamed to Cloudinary | Fixed |
| S19 | 45 vulnerable dependencies | Old lockfile | `npm audit fix`, upgrade, add CI check. Backend 48 → 2 (dev-only nodemon/minimatch): bcrypt 6 (also removes the DEP0169 warning), Mongoose 9, Cloudinary 2, multer 2, sharp 0.35, nodemailer 10, Express 4.22, body-parser removed. React apps: safe `npm audit fix`; the rest come from react-scripts 5 (CRA, unmaintained) build tooling | Fixed |
| S20 | Reset link hardcoded to localhost | Dev URL in code | `CLIENT_URL` env var | Fixed |

## Bugs

| ID | Issue | Why it happens | Fix and reasoning |
| --- | --- | --- | --- |
| B1 | Backend crashes on Linux at boot | `require("validateMongodbId")` vs file `validateMongoDbId.js`; Windows/macOS ignore case, Linux doesn't | Match the casing exactly. Always test on the OS you deploy to. Fixed in 9 controllers; a script now checks every relative require matches the file name case exactly. **Fixed** |
| B2 | Password re-hashed on unrelated saves | Pre-save hook calls `next()` without `return`, so hashing still runs | `if (!this.isModified("password")) return next();`. Real impact: requesting a reset saved the user and double-hashed the password, so login broke. **Fixed** |
| B3 | "DB connected" logged even when it isn't; crash later | `mongoose.connect` not awaited | `await` it, exit on failure, so the app fails fast and visibly. Server listens only after the DB connects; exits with code 1 on failure; unhandled rejections are logged and exit. **Fixed** |
| B4 | Admin login 500s for unknown email | Reads `.role` before null check | Check user exists first. Also checks password before role so the reply doesn't reveal which emails exist. **Fixed** |
| B5 | Logout doesn't clear the right token | Passes a string as the query filter | `findOneAndUpdate({ refreshToken }, ...)`. **Fixed** |
| B6 | All orders share one `paidAt`/`month` | `Date.now()` evaluated once when schema loads | Pass the function `Date.now`, derive month from `createdAt`. `paidAt` set on payment; `month` field removed. **Fixed** |
| B7 | Dashboard monthly chart wrong | Groups by stored `month` and builds dates from strings | `$group` by `$month: "$createdAt"` with a real date range. Reports group by `$month` of `createdAt` over a real 12-month window and count only paid orders. **Fixed** |
| B8 | Yearly stats key defined twice | Copy-paste | Remove duplicate. **Fixed** |
| B9 | Cart quantity update can 500 / race | No null check, `save()` not awaited | Check item, `await save()`, validate quantity. Also checks quantity against stock and scopes the item to the user. **Fixed** |
| B10 | Get/update order 500 on bad ID | No validation or null check | Validate ID, return 404 |
| B11 | Rating crashes on bad product | No existence check | 404 if missing; scope update to the product. **Fixed: product checked first, update scoped to the product, stars 1-5** |
| B12 | Image resize has no effect | Writes resized file then deletes it | Resize in memory, upload the result. **Fixed: resize happens in memory and the resized buffer is what gets uploaded** |
| B13 | Failed Cloudinary uploads look successful | Promise resolves on error | Reject on error, await deletes. **Fixed: helpers reject on error (upload returns 502), delete is awaited (404 if missing)** |
| B14 | Blog image upload throws | Imports module object as a function | Destructure `{ cloudinaryUploadImg }`. **Fixed** |
| B15 | Orders created with no items | Items built on mount before cart loads | Build order from the server-side cart. Order built on the server from the DB cart at checkout. **Fixed** |
| B16 | Paid customer can lose cart and order | Cart deleted without waiting for order creation | Server creates order and clears cart in one transaction. Order created before payment; payment verification marks it paid, reduces stock and clears the cart in one MongoDB transaction. **Fixed** |
| B17 | Pages crash when a product or blog has no images | `images[0].url` read in 10+ places with no check; one product without images (e.g. failed upload) crashed the home page | One helper (`Frontend/src/utils/productImage.js`: `getProductImage`, `getBlogImage`) used everywhere, falling back to a local placeholder. Placeholder paths start with `/` so they work on nested routes like `/product/:id`. Single blog page now shows the blog's own image instead of a fixed one. **Fixed** |
| B18 | Cart page opens before add completes | `navigate` passed as 2nd arg to `dispatch` | `await dispatch(...).unwrap()` then navigate. Navigate only after the server accepts the item; cart errors (e.g. "Only 2 left") now show the server message. **Fixed** |
| B19 | Admin Orders page empty | Request sent without token | Shared axios instance with auth interceptor |
| B20 | Expired token breaks everything silently | Auth header computed once at module load, no refresh | Interceptor reads token per request, handles 401 with refresh/logout |
| B21 | Effect runs every render; popular list wrong | Missing deps array; logic in wrong branch | Correct deps and filter with `.filter()` |
| B22 | Auth/validation errors return 500 | Errors thrown while status is still 200 | `ApiError` class carrying the right status code. **Fixed: `ApiError` everywhere, `validateMongoDbId` returns 400, errorHandler maps ValidationError/CastError → 400 and duplicate key 11000 → 409, every `try { } catch (e) { throw new Error(e) }` removed, 404s for missing records** |

## Architecture and code quality

- **`catch (e) { throw new Error(e) }` everywhere**: loses error type; `express-async-handler` already forwards errors. Remove and use typed errors. **Done.**
- **No validation layer**: add schema validation middleware so controllers only see clean data.
- **`userCtrl.js` does everything**: split by domain and move order/payment logic to a service so it can be unit tested and wrapped in a transaction.
- **Inconsistent REST design** (`DELETE` to update quantity, `getaOrder`): resource-based routes and one response shape make clients simpler.
- **Five identical CRUD controllers**: a generic factory follows DRY. **Done:** `utils/crudFactory.js` builds create/update/delete/get handlers with a field allowlist (no mass assignment), validators on update and 404s; brand, colour, both category types, coupon and enquiry use it.
- **Duplicated auth header code in pages**: one axios instance with interceptors.
- **`setTimeout` to wait for requests**: guessing timing causes races; await the thunk instead.
- **Schema gaps**: unused `User.cart`, no enums, category/brand as strings, `country` dropped silently.
- **No tests, lint or CI**: Jest + Supertest + mongodb-memory-server for the critical paths.

## Frontend-backend integration

- Checkout is driven by the browser in several separate requests, so partial failures leave inconsistent state. The server should own it: pending order, then payment, then verification, then paid.
- Razorpay signature never sent to the backend, so verification is impossible until the client forwards `razorpay_signature`.
- Logout is client-only, so the refresh cookie stays valid. Call `/logout`.
- Refresh cookie set and cleared with different options; cross-site cookies need `sameSite`, `secure`, CORS `credentials`.
- Errors are stored as raw axios errors, so users never see the server message.
- Shipping fee added only on the client, so stored totals don't match the charge.
- Store filter options built from filtered results; load them from brand/category endpoints instead.

## Performance

- Unbounded list endpoints: always paginate with a max limit.
- Heavy `populate` calls: select only needed fields.
- Missing indexes on `Cart.userId`, `Order.user`, `Order.createdAt`, product filter fields.
- Ratings embedded in products grow forever: separate reviews collection plus a cached average.
- `isAdmin` re-queries the user already loaded by `authMiddleware`.
- Product page fetches the whole catalogue for four items.
- Multer writes to local disk: breaks on multi-instance hosting; use memory storage.

## Checkout flow after the rebuild (how to explain it)

1. Add to cart: server validates product, colour, quantity vs stock and stores the DB price.
2. Checkout: browser sends only the address. Server re-prices the cart, adds the shipping fee, creates a Razorpay order for that exact amount and saves our order as "Pending Payment".
3. Payment: Razorpay returns `order_id`, `payment_id`, `signature`. Server recomputes the HMAC with the secret; only a matching signature can mark the order paid.
4. Fulfil (one transaction): claim the order pending to paid atomically, reduce stock with `quantity >= n` in the same update so stock never goes negative, clear the cart.
5. If stock ran out between checkout and payment: put back what was taken, mark "Refund Pending", return 409.

6. Webhook: Razorpay also calls `/api/payment/webhook` directly. It runs the same idempotent fulfilment, so browser + webhook racing still fulfils once. The amount must match exactly; `payment.failed` marks the order "Payment Failed" (a later successful retry still completes it).
7. Expiry: when a user checks out again, their unpaid orders older than 30 minutes become "Cancelled" (`expired`). No cron job needed. A late captured payment for an expired order is still honoured.

Inventory: stock is reduced only for paid orders and can't go negative. Still to do: automatic refunds via the Razorpay API.

## Missing features to build

Server-side checkout and pricing, payment webhook with idempotency, inventory decrement in a transaction,
coupon application on the server, order status enum and cancellation, backend text search and pagination,
verified-purchase reviews, admin user management UI, email verification, order emails, tests and deployment docs.
