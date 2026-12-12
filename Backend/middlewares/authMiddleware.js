const User = require("../models/userModel");

const jwt = require("jsonwebtoken");
const asyncHandler = require("express-async-handler");

// 401 = "we don't know who you are" (missing, bad or expired token, or the account no longer exists).
// 403 = "we know who you are, but you're not allowed" (blocked account, not an admin).
const authMiddleware = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers?.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;

  if (!token) {
    res.status(401);
    throw new Error("Not authorized: no token attached to the request");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Only access tokens are accepted here (old tokens without a type, or a
    // refresh token, are refused).
    if (decoded.type !== "access") throw new Error("wrong token type");
  } catch (error) {
    res.status(401);
    throw new Error("Not authorized: token is invalid or expired, please log in again");
  }

  // A valid signature only proves we issued the token. The account may have been
  // deleted or blocked since then, so check its current state on every request.
  const user = await User.findById(decoded?.id);
  if (!user) {
    res.status(401);
    throw new Error("Not authorized: this account no longer exists");
  }
  // Tokens issued before a password change (e.g. stolen ones) stop working.
  if (user.changedPasswordAfter(decoded.iat)) {
    res.status(401);
    throw new Error("Password was changed recently, please log in again");
  }
  if (user.isBlocked) {
    res.status(403);
    throw new Error("This account has been blocked");
  }

  req.user = user;
  next();
});

// Must run after authMiddleware, which has already loaded the user,
// so there is no need to query the database again.
const isAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    res.status(403);
    return next(new Error("Admin access required"));
  }
  next();
};

module.exports = { authMiddleware, isAdmin };
