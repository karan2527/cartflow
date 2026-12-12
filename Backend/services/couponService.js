const Coupon = require("../models/couponModel");
const Order = require("../models/orderModel");
const ApiError = require("../utils/ApiError");
const { SHIPPING_FEE } = require("../config/constants");

// Coupons are applied ONLY on the server. The browser sends a code; the price,
// the discount and the total are always computed here from the database, so a
// client can't send its own discount or a lower total.

// Money is rounded to whole paise (2 decimals) at every step, so the amount we
// store, show and charge through Razorpay is always the same number.
const roundMoney = (amount) => Math.round(amount * 100) / 100;

const normaliseCode = (code) => (typeof code === "string" ? code.trim().toUpperCase() : "");

// Orders that "used" a coupon: paid and not cancelled. A cancelled order gives
// the coupon back, and an unpaid checkout doesn't use it up.
const usedCouponFilter = (userId, code) => ({
  user: userId,
  "coupon.code": code,
  paymentStatus: "paid",
  orderStatus: { $ne: "Cancelled" },
});

// Finds a coupon the user may use right now, or throws a 400 that explains why not.
// Rule: each coupon can be used once per customer.
const findUsableCoupon = async (userId, rawCode) => {
  const code = normaliseCode(rawCode);
  if (!code || code.length > 50) throw new ApiError(400, "Enter a coupon code");

  const coupon = await Coupon.findOne({ name: code });
  if (!coupon) throw new ApiError(400, "This coupon code is not valid");
  if (coupon.expiry.getTime() < Date.now()) throw new ApiError(400, "This coupon has expired");

  if (await Order.exists(usedCouponFilter(userId, code))) {
    throw new ApiError(400, "You have already used this coupon");
  }
  return coupon;
};

// The single place where an order's money is worked out.
// The discount applies to the items only, never to shipping.
const priceOrder = (orderItems, coupon) => {
  const itemsTotal = roundMoney(
    orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  );
  const discountAmount = coupon ? roundMoney((itemsTotal * coupon.discount) / 100) : 0;
  const totalPrice = roundMoney(itemsTotal + SHIPPING_FEE);
  return {
    itemsTotal,
    shippingFee: SHIPPING_FEE,
    discountAmount,
    totalPrice, // before the discount
    totalPriceAfterDiscount: roundMoney(totalPrice - discountAmount), // what is charged
    coupon: coupon
      ? { code: coupon.name, discount: coupon.discount, amount: discountAmount }
      : undefined,
  };
};

module.exports = { findUsableCoupon, priceOrder, normaliseCode, roundMoney };
