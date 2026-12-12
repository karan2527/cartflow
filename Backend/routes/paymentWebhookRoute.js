const express = require("express");
const { razorpayWebhook } = require("../controller/paymentCtrl");

const router = express.Router();

// Razorpay signs the exact bytes it sends, so this route needs the raw body.
// That's why this router is mounted in index.js BEFORE the global JSON parser,
// and uses express.raw here: parsing and re-serialising the JSON could change
// the bytes and break the signature check.
router.post("/webhook", express.raw({ type: "application/json" }), razorpayWebhook);

module.exports = router;
