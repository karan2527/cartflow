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
| S2 | Reset token returned in API response | Debug convenience left in | Send token only by email. Anyone can request a reset for any email, so returning the token = account takeover | Planned |
| S3 | Register does `User.create(req.body)` | Mass assignment: every body field is saved | Whitelist fields (`firstname`, `lastname`, `email`, `mobile`, `password`). Otherwise a client can send `role: "admin"`. Also stopped returning the password hash from register | Fixed |
| S4 | `all-users` and `DELETE /user/:id` have no auth | Middleware forgotten on routes | Add `authMiddleware, isAdmin`. Authorization must be enforced per route on the server, not hidden in the UI. Admin panel's customer list now sends its token | Fixed |
| S5 | Payment amount, cart price and order total come from the client | Frontend computes totals and sends them | Compute totals from DB prices on the server. Never trust the client for anything that costs money | Planned |
| S6 | Payment "verification" just echoes input | Step left unimplemented | Verify Razorpay HMAC-SHA256 signature of `order_id|payment_id` with the secret; add webhook as source of truth; make it idempotent so duplicate callbacks don't double-create | Planned |
| S7 | Password hashes and refresh tokens in responses | Whole user document returned / populated | `select: false` on sensitive fields + `toJSON` transform. Defense in depth: hashes shouldn't leave the DB | Planned |
| S8 | Access and refresh tokens share one secret | Same `JWT_SECRET` for both | Separate secrets (and a `type` claim) so a refresh token can't be used as an access token | Planned |
| S9 | Auth middleware ignores `isBlocked` and deleted users | Only verifies signature | Reject if user missing or blocked; return 401/403. A valid signature isn't the same as a valid account | Planned |
| S10 | Revenue analytics not admin-only | Missing `isAdmin` | Add `isAdmin` | Planned |
| S11 | Enquiry list (PII) is public | GET routes left open | Protect GET routes with admin auth | Planned |
| S12 | Stored XSS via `dangerouslySetInnerHTML`, token in localStorage | Rich text rendered raw | Sanitize with DOMPurify; longer term keep tokens out of localStorage. XSS + localStorage token = session theft | Planned |
| S13 | NoSQL operator injection in product filter | Query string turned straight into a Mongo filter | Allowlist filter keys and operators, enable `sanitizeFilter` | Planned |
| S14 | Change password doesn't ask for current password | Missing check | Require current password so a stolen session can't lock the owner out | Planned |
| S15 | Stack traces sent to clients | Error handler always includes `stack` | Only in development. Stack traces leak internals | Planned |
| S16 | Open CORS, no helmet, no rate limit | Defaults never tightened | CORS allowlist, `helmet`, rate limit login/reset to stop brute force | Planned |
| S17 | Status, stars, quantity accept any value | No validation layer | Joi/Zod validation middleware; enums in schema | Planned |
| S18 | Upload filter trusts client mimetype | Header is client-controlled | Check file signature (magic bytes) | Planned |
| S19 | 45 vulnerable dependencies | Old lockfile | `npm audit fix`, upgrade, add CI check | Planned |
| S20 | Reset link hardcoded to localhost | Dev URL in code | `CLIENT_URL` env var | Planned |

## Bugs

| ID | Issue | Why it happens | Fix and reasoning |
| --- | --- | --- | --- |
| B1 | Backend crashes on Linux at boot | `require("validateMongodbId")` vs file `validateMongoDbId.js`; Windows/macOS ignore case, Linux doesn't | Match the casing exactly. Always test on the OS you deploy to |
| B2 | Password re-hashed on unrelated saves | Pre-save hook calls `next()` without `return`, so hashing still runs | `if (!this.isModified("password")) return next();` |
| B3 | "DB connected" logged even when it isn't; crash later | `mongoose.connect` not awaited | `await` it, exit on failure, so the app fails fast and visibly |
| B4 | Admin login 500s for unknown email | Reads `.role` before null check | Check user exists first |
| B5 | Logout doesn't clear the right token | Passes a string as the query filter | `findOneAndUpdate({ refreshToken }, ...)` |
| B6 | All orders share one `paidAt`/`month` | `Date.now()` evaluated once when schema loads | Pass the function `Date.now`, derive month from `createdAt` |
| B7 | Dashboard monthly chart wrong | Groups by stored `month` and builds dates from strings | `$group` by `$month: "$createdAt"` with a real date range |
| B8 | Yearly stats key defined twice | Copy-paste | Remove duplicate |
| B9 | Cart quantity update can 500 / race | No null check, `save()` not awaited | Check item, `await save()`, validate quantity |
| B10 | Get/update order 500 on bad ID | No validation or null check | Validate ID, return 404 |
| B11 | Rating crashes on bad product | No existence check | 404 if missing; scope update to the product |
| B12 | Image resize has no effect | Writes resized file then deletes it | Resize in memory, upload the result |
| B13 | Failed Cloudinary uploads look successful | Promise resolves on error | Reject on error, await deletes |
| B14 | Blog image upload throws | Imports module object as a function | Destructure `{ cloudinaryUploadImg }` |
| B15 | Orders created with no items | Items built on mount before cart loads | Build order from the server-side cart |
| B16 | Paid customer can lose cart and order | Cart deleted without waiting for order creation | Server creates order and clears cart in one transaction |
| B17 | Product page crashes with no images | `images[0].url` without optional chaining | `images?.[0]?.url` |
| B18 | Cart page opens before add completes | `navigate` passed as 2nd arg to `dispatch` | `await dispatch(...).unwrap()` then navigate |
| B19 | Admin Orders page empty | Request sent without token | Shared axios instance with auth interceptor |
| B20 | Expired token breaks everything silently | Auth header computed once at module load, no refresh | Interceptor reads token per request, handles 401 with refresh/logout |
| B21 | Effect runs every render; popular list wrong | Missing deps array; logic in wrong branch | Correct deps and filter with `.filter()` |
| B22 | Auth/validation errors return 500 | Errors thrown while status is still 200 | `ApiError` class carrying the right status code |

## Architecture and code quality

- **`catch (e) { throw new Error(e) }` everywhere**: loses error type; `express-async-handler` already forwards errors. Remove and use typed errors.
- **No validation layer**: add schema validation middleware so controllers only see clean data.
- **`userCtrl.js` does everything**: split by domain and move order/payment logic to a service so it can be unit tested and wrapped in a transaction.
- **Inconsistent REST design** (`DELETE` to update quantity, `getaOrder`): resource-based routes and one response shape make clients simpler.
- **Five identical CRUD controllers**: a generic factory follows DRY.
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

## Missing features to build

Server-side checkout and pricing, payment webhook with idempotency, inventory decrement in a transaction,
coupon application on the server, order status enum and cancellation, backend text search and pagination,
verified-purchase reviews, admin user management UI, email verification, order emails, tests and deployment docs.
