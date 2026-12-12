const jwt = require("jsonwebtoken");

// Short-lived token sent with every API request (Authorization: Bearer ...).
// The "type" claim stops a refresh token from being used here and vice versa.
const generateToken = (id) => {
  return jwt.sign({ id, type: "access" }, process.env.JWT_SECRET, { expiresIn: "1d" });
};

module.exports = { generateToken };
