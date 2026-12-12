const asyncHandler = require("express-async-handler");
const { razorpayKeyId } = require("../config/razorpay");
const {
  createCheckoutOrder,
  verifyPayment,
  handleWebhookEvent,
} = require("../services/orderService");

// POST /api/user/order/checkout
// Body: { shippingInfo, couponCode? }. Any amount, price or discount sent by
// the client is ignored: the total is computed from the user's cart, current
// product prices and the coupon as stored in the database.
const checkout = asyncHandler(async (req, res) => {
  const { razorpayOrder, order } = await createCheckoutOrder(
    req.user._id,
    req.body?.shippingInfo,
    req.body?.couponCode
  );
  res.status(201).json({
    success: true,
    order: razorpayOrder,
    keyId: razorpayKeyId,
    orderId: order._id,
    totalPrice: order.totalPrice,
    totalPriceAfterDiscount: order.totalPriceAfterDiscount,
  });
});

// POST /api/user/order/paymentVerification
// Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature } from Razorpay's checkout handler.
const paymentVerification = asyncHandler(async (req, res) => {
  const order = await verifyPayment(req.user._id, req.body);
  res.json({ success: true, order });
});

// POST /api/payment/webhook (called by Razorpay, not by the browser).
// req.body is the raw Buffer here: see routes/paymentWebhookRoute.js.
// Any valid, signed event gets a 200 so Razorpay doesn't keep retrying it;
// only a bad signature (400) or missing configuration (503) is an error.
const razorpayWebhook = asyncHandler(async (req, res) => {
  const result = await handleWebhookEvent(req.body, req.headers["x-razorpay-signature"]);
  console.log(`Razorpay webhook: ${result.status}${result.reason ? ` (${result.reason})` : ""}`);
  res.json({ received: true });
});

module.exports = {
  checkout,
  paymentVerification,
  razorpayWebhook,
};
