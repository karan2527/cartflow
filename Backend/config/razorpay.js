const Razorpay = require("razorpay");

// Razorpay credentials come only from environment variables.
// The secret must never be committed to source control or sent to the browser.
const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET } = process.env;

if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
  // Fail fast at startup with a clear message instead of failing on the first payment.
  throw new Error(
    "Missing Razorpay configuration: set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Backend/.env (see .env.example)"
  );
}

const razorpayInstance = new Razorpay({
  key_id: RAZORPAY_KEY_ID,
  key_secret: RAZORPAY_KEY_SECRET,
});

module.exports = {
  razorpayInstance,
  // The key ID is public by design (the Razorpay checkout widget needs it),
  // so the backend hands it to the frontend instead of the frontend hardcoding it.
  razorpayKeyId: RAZORPAY_KEY_ID,
  // Server-only: used to verify payment signatures. Never send this to the client.
  razorpayKeySecret: RAZORPAY_KEY_SECRET,
  // Optional: set when a webhook is configured in the Razorpay dashboard.
  // Without it the app still runs; only the webhook endpoint is disabled.
  razorpayWebhookSecret: RAZORPAY_WEBHOOK_SECRET || null,
};
