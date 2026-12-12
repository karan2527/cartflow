const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const Order = require("../models/orderModel");
const ApiError = require("../utils/ApiError");
const {
  previewCartTotals,
  cancelOrder,
  markRefunded,
} = require("../services/orderService");

// POST /api/user/cart/apply-coupon   Body: { coupon }
// Returns the server's prices for the current cart with that coupon. Nothing
// is saved: checkout re-validates the code and prices the cart again.
const applyCoupon = asyncHandler(async (req, res) => {
  const totals = await previewCartTotals(req.user._id, req.body?.coupon);
  res.json(totals);
});

// GET /api/user/order/:id   A customer's own order, with everything the
// order page shows. Filtering by user as well as id stops one customer from
// reading another's order by guessing ids (IDOR): they get a 404.
const getMyOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid order id");
  const order = await Order.findOne({ _id: id, user: req.user._id })
    .populate("orderItems.product", "title images price")
    .populate("orderItems.color", "title");
  if (!order) throw new ApiError(404, "Order not found");
  res.json(order);
});

// PUT /api/user/order/:id/cancel   The customer cancels their own order.
const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await cancelOrder(req.params.id, req.user._id, "customer");
  res.json(order);
});

// PUT /api/user/order/:id/refunded   (admin) The refund was done in Razorpay.
const markOrderRefunded = asyncHandler(async (req, res) => {
  res.json(await markRefunded(req.params.id));
});

module.exports = { applyCoupon, getMyOrder, cancelMyOrder, markOrderRefunded };
