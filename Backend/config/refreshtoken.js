const jwt = require("jsonwebtoken");

// Refresh tokens use their OWN secret. Before, access and refresh tokens were
// signed with the same JWT_SECRET, so either one was accepted where the other
// was expected (a long-lived refresh token worked as an access token).
const { REFRESH_TOKEN_SECRET } = process.env;
if (!REFRESH_TOKEN_SECRET) {
  throw new Error(
    "Missing REFRESH_TOKEN_SECRET in Backend/.env (see .env.example). It must differ from JWT_SECRET."
  );
}

const REFRESH_TOKEN_TTL_MS = 3 * 24 * 60 * 60 * 1000; // 3 days

const generateRefreshToken = (id) =>
  jwt.sign({ id, type: "refresh" }, REFRESH_TOKEN_SECRET, {
    expiresIn: REFRESH_TOKEN_TTL_MS / 1000,
  });

// Throws if the token is invalid, expired, or not a refresh token.
const verifyRefreshToken = (token) => {
  const decoded = jwt.verify(token, REFRESH_TOKEN_SECRET);
  if (decoded.type !== "refresh") throw new Error("Not a refresh token");
  return decoded;
};

// Same options when setting and clearing, otherwise browsers keep the old cookie.
// In production the frontend and API are usually on different domains, which
// needs SameSite=None + Secure (HTTPS) for the cookie to be sent at all.
const isProduction = process.env.NODE_ENV === "production";
const refreshCookieOptions = {
  httpOnly: true, // JavaScript in the page can't read it (protects against XSS theft)
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/api/user",
};

module.exports = {
  generateRefreshToken,
  verifyRefreshToken,
  refreshCookieOptions,
  REFRESH_TOKEN_TTL_MS,
};
