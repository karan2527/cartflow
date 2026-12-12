const crypto = require("crypto");
const mongoose = require("mongoose");

const Cart = require("../models/cartModel");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const ApiError = require("../utils/ApiError");
const { findUsableCoupon, priceOrder } = require("./couponService");
const { sendOrderConfirmation, sendOrderCancelled } = require("./orderEmailService");
const {
  razorpayInstance,
  razorpayKeySecret,
  razorpayWebhookSecret,
} = require("../config/razorpay");

// Checkout and payment rules live here, not in the browser:
// - prices and totals are always computed from the database
// - an order only becomes "paid" after Razorpay's signature is verified
// - stock is reduced only for paid orders, and never below zero

const ORDER_STATUS = {
  PENDING_PAYMENT: "Pending Payment",
  ORDERED: "Ordered",
  PROCESSED: "Processed",
  SHIPPED: "Shipped",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  REFUND_PENDING: "Refund Pending",
  PAYMENT_FAILED: "Payment Failed",
  CANCELLED: "Cancelled",
};

// Statuses an admin may set by hand on a paid order (the rest are set by the
// payment flow). "Cancelled" goes through cancelOrder so stock is restored.
const ADMIN_SETTABLE_STATUSES = [
  ORDER_STATUS.ORDERED,
  ORDER_STATUS.PROCESSED,
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.OUT_FOR_DELIVERY,
  ORDER_STATUS.DELIVERED,
  ORDER_STATUS.CANCELLED,
];

// A customer can cancel until the parcel leaves the warehouse.
const CANCELLABLE_STATUSES = [
  ORDER_STATUS.PENDING_PAYMENT,
  ORDER_STATUS.PAYMENT_FAILED,
  ORDER_STATUS.ORDERED,
  ORDER_STATUS.PROCESSED,
];

// What Razorpay must charge for this order. Orders from before coupons existed
// have totalPriceAfterDiscount equal to totalPrice, so this works for them too.
const payableAmount = (order) => order.totalPriceAfterDiscount ?? order.totalPrice;

// One entry per status change, shown to the customer as a timeline.
const historyEntry = (status, note) => ({ status, at: new Date(), ...(note ? { note } : {}) });

// Unpaid orders older than this are expired when the same user checks out again.
const PENDING_ORDER_TTL_MS = 30 * 60 * 1000;

// Payment states from which a verified payment can still complete the order.
// "expired" is included: if Razorpay captured the money late, we must still
// honour it (or flag a refund), never silently drop it.
const PAYABLE_STATUSES = ["pending", "failed", "expired"];

const REQUIRED_SHIPPING_FIELDS = [
  "firstname",
  "lastname",
  "address",
  "city",
  "state",
  "country",
  "pincode",
];

const validateShippingInfo = (shippingInfo) => {
  if (!shippingInfo || typeof shippingInfo !== "object") {
    throw new ApiError(400, "Shipping information is required");
  }
  const clean = {};
  for (const field of REQUIRED_SHIPPING_FIELDS) {
    const value = shippingInfo[field];
    if (value === undefined || value === null || String(value).trim() === "") {
      throw new ApiError(400, `Shipping ${field} is required`);
    }
    clean[field] = String(value).trim();
  }
  if (!/^\d{6}$/.test(clean.pincode)) {
    throw new ApiError(400, "Pincode must be a 6-digit number");
  }
  clean.pincode = Number(clean.pincode);
  if (shippingInfo.other) clean.other = String(shippingInfo.other).trim();
  return clean;
};

// Loads the user's cart with current product data and checks every line can be bought.
const loadPurchasableCart = async (userId) => {
  const cartItems = await Cart.find({ userId }).populate("productId");
  if (cartItems.length === 0) {
    throw new ApiError(400, "Your cart is empty");
  }

  // The same product can appear on several lines (e.g. different colours),
  // so check stock against the total quantity per product.
  const requestedPerProduct = new Map();
  for (const item of cartItems) {
    if (!item.productId) {
      throw new ApiError(
        409,
        "A product in your cart is no longer available. Please remove it and try again."
      );
    }
    const id = item.productId._id.toString();
    requestedPerProduct.set(id, (requestedPerProduct.get(id) || 0) + item.quantity);
  }
  for (const item of cartItems) {
    const product = item.productId;
    const requested = requestedPerProduct.get(product._id.toString());
    if (requested > product.quantity) {
      throw new ApiError(
        409,
        product.quantity > 0
          ? `Only ${product.quantity} of "${product.title}" left in stock. Please update your cart.`
          : `"${product.title}" is out of stock. Please remove it from your cart.`
      );
    }
  }
  return cartItems;
};

// Step 1 of checkout: price the cart on the server, create a Razorpay order for
// that exact amount, and save our order as "Pending Payment".
// Marks this user's old unpaid orders as expired so they don't pile up as
// "Pending Payment" forever. Done here instead of with a scheduled job, so no
// extra infrastructure is needed.
const expireStalePendingOrders = (userId) =>
  Order.updateMany(
    {
      user: userId,
      paymentStatus: { $in: ["pending", "failed"] },
      createdAt: { $lt: new Date(Date.now() - PENDING_ORDER_TTL_MS) },
    },
    {
      $set: { paymentStatus: "expired", orderStatus: ORDER_STATUS.CANCELLED },
      $push: { statusHistory: historyEntry(ORDER_STATUS.CANCELLED, "Not paid in time") },
    }
  );

// Snapshot each line with the CURRENT database price. Prices sent by the
// client (or stored in the cart earlier) are never used.
const toOrderItems = (cartItems) =>
  cartItems.map((item) => ({
    product: item.productId._id,
    color: item.color,
    quantity: item.quantity,
    price: item.productId.price,
  }));

// Used by the "Apply coupon" button: the same pricing as checkout, without
// creating anything, so the total the customer sees is the one they pay.
const previewCartTotals = async (userId, couponCode) => {
  const cartItems = await loadPurchasableCart(userId);
  const coupon = couponCode ? await findUsableCoupon(userId, couponCode) : null;
  return priceOrder(toOrderItems(cartItems), coupon);
};

const createCheckoutOrder = async (userId, shippingInfo, couponCode) => {
  const cleanShipping = validateShippingInfo(shippingInfo);
  await expireStalePendingOrders(userId);
  const cartItems = await loadPurchasableCart(userId);
  // Re-checked here even if the customer applied it a minute ago: it may have
  // expired or been used on another order since.
  const coupon = couponCode ? await findUsableCoupon(userId, couponCode) : null;

  const orderItems = toOrderItems(cartItems);
  const pricing = priceOrder(orderItems, coupon);

  const order = new Order({
    user: userId,
    shippingInfo: cleanShipping,
    orderItems,
    shippingFee: pricing.shippingFee,
    totalPrice: pricing.totalPrice,
    totalPriceAfterDiscount: pricing.totalPriceAfterDiscount,
    coupon: pricing.coupon,
    paymentStatus: "pending",
    orderStatus: ORDER_STATUS.PENDING_PAYMENT,
    statusHistory: [historyEntry(ORDER_STATUS.PENDING_PAYMENT)],
  });

  // Razorpay works in paise (integer). Our order id is the receipt so the
  // payment can be matched to our order in the Razorpay dashboard.
  const razorpayOrder = await razorpayInstance.orders.create({
    amount: Math.round(payableAmount(order) * 100),
    currency: "INR",
    receipt: order._id.toString(),
  });

  order.paymentInfo = { razorpayOrderId: razorpayOrder.id };
  await order.save();

  return { razorpayOrder, order };
};

// Razorpay signs "order_id|payment_id" with our key secret (HMAC-SHA256).
// Only someone with the secret can produce a valid signature, so a client
// cannot fake a successful payment.
// timingSafeEqual throws on different lengths, and a constant-time compare
// stops attackers learning the signature byte by byte from response times.
const hmacMatches = (secret, data, signature) => {
  const expected = crypto.createHmac("sha256", secret).update(data).digest("hex");
  const expectedBuf = Buffer.from(expected);
  const givenBuf = Buffer.from(String(signature || ""));
  return (
    expectedBuf.length === givenBuf.length &&
    crypto.timingSafeEqual(expectedBuf, givenBuf)
  );
};

const isValidPaymentSignature = (razorpayOrderId, razorpayPaymentId, signature) =>
  hmacMatches(razorpayKeySecret, `${razorpayOrderId}|${razorpayPaymentId}`, signature);

// Runs `work` in a MongoDB transaction so stock, order and cart change together
// or not at all. Atlas supports transactions; a standalone local mongod does not,
// so in that case we run without one (work() also undoes its own stock changes).
const runInTransaction = async (work) => {
  let session;
  try {
    session = await mongoose.startSession();
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    // Standalone servers reject sessions with code 20 (IllegalOperation); the
    // wording differs between driver versions, so check both.
    const transactionsUnsupported =
      error?.code === 20 ||
      /Transaction numbers are only allowed|does not support retryable writes|replica set/i.test(
        error?.message
      );
    if (!transactionsUnsupported) throw error;
    return work(null);
  } finally {
    if (session) await session.endSession();
  }
};

const fulfilPaidOrder = async (orderId, userId, razorpayPaymentId) =>
  runInTransaction(async (session) => {
    // Atomically "claim" the order: only one request can move it from pending
    // to paid. A duplicate or concurrent verification gets null here and does nothing.
    const order = await Order.findOneAndUpdate(
      { _id: orderId, paymentStatus: { $in: PAYABLE_STATUSES } },
      {
        $set: {
          paymentStatus: "paid",
          paidAt: new Date(),
          "paymentInfo.razorpayPaymentId": razorpayPaymentId,
        },
      },
      { returnDocument: "after", session }
    );
    if (!order) return { alreadyProcessed: true };

    // Reduce stock only if enough is left. The condition and the update happen in
    // one database operation, so two buyers can't both take the last item.
    const decremented = [];
    let outOfStockItem = null;
    for (const item of order.orderItems) {
      const result = await Product.updateOne(
        { _id: item.product, quantity: { $gte: item.quantity } },
        { $inc: { quantity: -item.quantity, sold: item.quantity } },
        { session }
      );
      if (result.modifiedCount !== 1) {
        outOfStockItem = item;
        break;
      }
      decremented.push(item);
    }

    if (outOfStockItem) {
      // Stock ran out between checkout and payment. Put back what we took, keep
      // the payment recorded, and flag the order so the money is refunded.
      for (const item of decremented) {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { quantity: item.quantity, sold: -item.quantity } },
          { session }
        );
      }
      order.orderStatus = ORDER_STATUS.REFUND_PENDING;
      order.refundStatus = "pending";
      order.statusHistory.push(historyEntry(ORDER_STATUS.REFUND_PENDING, "Item sold out"));
      await order.save({ session });
      return { order, outOfStock: true };
    }

    order.orderStatus = ORDER_STATUS.ORDERED;
    order.statusHistory.push(historyEntry(ORDER_STATUS.ORDERED, "Payment received"));
    await order.save({ session });
    await Cart.deleteMany({ userId }, { session });
    return { order, outOfStock: false };
  });

const OUT_OF_STOCK_MESSAGE =
  "Your payment was received, but an item sold out before it completed. The order is marked for a full refund.";

// Step 2 of checkout: called after Razorpay's popup reports success.
const verifyPayment = async (userId, body) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body || {};
  if (
    ![razorpay_order_id, razorpay_payment_id, razorpay_signature].every(
      (value) => typeof value === "string" && value.length > 0
    )
  ) {
    throw new ApiError(400, "Missing payment details");
  }

  if (!isValidPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    throw new ApiError(400, "Payment verification failed");
  }

  // Filtering by user too means nobody can complete someone else's order (IDOR).
  const order = await Order.findOne({
    "paymentInfo.razorpayOrderId": razorpay_order_id,
    user: userId,
  });
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  const result = await completePayment(order, razorpay_payment_id);
  if (result.outOfStock) throw new ApiError(409, OUT_OF_STOCK_MESSAGE);
  return result.order;
};

// Shared by the browser callback and the webhook, so both paths run exactly
// the same idempotent fulfilment. Whichever arrives first does the work; the
// other finds the order already paid and changes nothing.
const completePayment = async (order, razorpayPaymentId) => {
  if (order.paymentStatus !== "paid") {
    const result = await fulfilPaidOrder(order._id, order.user, razorpayPaymentId);
    if (!result.alreadyProcessed) {
      // Only the request that won the atomic pending -> paid claim gets here, so
      // the email goes out exactly once even if the browser and the webhook
      // both report the payment. Not awaited: a mail problem must never fail
      // (or slow down) a payment that has already succeeded.
      if (!result.outOfStock) sendOrderConfirmation(result.order._id);
      return result;
    }
  }
  const current = await Order.findById(order._id);
  return {
    order: current,
    outOfStock: current.orderStatus === ORDER_STATUS.REFUND_PENDING,
    alreadyProcessed: true,
  };
};

// Razorpay -> our server notification. It arrives even if the customer closed
// the tab before the browser could call paymentVerification.
// Returns a short description of what was done (for the log and the response).
const handleWebhookEvent = async (rawBody, signature) => {
  if (!razorpayWebhookSecret) {
    console.warn("Razorpay webhook received but RAZORPAY_WEBHOOK_SECRET is not set");
    throw new ApiError(503, "Webhook is not configured");
  }
  // The signature covers the exact raw bytes Razorpay sent, so it must be
  // checked before (and without) parsing or reformatting the JSON.
  if (!Buffer.isBuffer(rawBody) || !hmacMatches(razorpayWebhookSecret, rawBody, signature)) {
    throw new ApiError(400, "Invalid webhook signature");
  }

  let event;
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch (error) {
    throw new ApiError(400, "Invalid webhook body");
  }

  const payment = event?.payload?.payment?.entity;
  const razorpayOrderId = payment?.order_id || event?.payload?.order?.entity?.id;
  const handled = ["payment.captured", "order.paid", "payment.failed"];
  if (!handled.includes(event?.event) || !razorpayOrderId) {
    return { status: "ignored", reason: `unhandled event ${event?.event}` };
  }

  // No user check here: the caller is Razorpay (proved by the signature), not a customer.
  const order = await Order.findOne({ "paymentInfo.razorpayOrderId": razorpayOrderId });
  if (!order) {
    console.warn(`Webhook ${event.event} for unknown Razorpay order ${razorpayOrderId}`);
    return { status: "ignored", reason: "unknown order" };
  }

  if (event.event === "payment.failed") {
    // Only an unpaid order can be marked failed; a paid order is never downgraded.
    await Order.updateOne(
      { _id: order._id, paymentStatus: "pending" },
      { $set: { paymentStatus: "failed", orderStatus: ORDER_STATUS.PAYMENT_FAILED } }
    );
    return { status: "payment failed recorded" };
  }

  // The amount Razorpay captured must be exactly what we asked for.
  const expectedPaise = Math.round(payableAmount(order) * 100);
  if (payment?.amount !== expectedPaise) {
    console.error(
      `Webhook amount mismatch for order ${order._id}: got ${payment?.amount}, expected ${expectedPaise}`
    );
    return { status: "ignored", reason: "amount mismatch" };
  }

  const result = await completePayment(order, payment.id);
  if (result.outOfStock) {
    console.error(`Order ${order._id} paid but out of stock: refund needed`);
    return { status: "refund pending" };
  }
  return { status: result.alreadyProcessed ? "already processed" : "fulfilled" };
};

// Cancels an order and, for a paid order, puts its items back in stock.
// userId is the customer (they can only cancel their own orders); pass null
// when an admin cancels. Money is NOT refunded automatically: the order is
// marked refundStatus "pending" and the admin refunds it in Razorpay, then
// clicks "Mark refunded". (Automatic refunds via the Razorpay API are a
// possible next step; doing it by hand keeps a person in the loop for money.)
const cancelOrder = async (orderId, userId, cancelledBy = "customer") => {
  if (!mongoose.isValidObjectId(orderId)) throw new ApiError(400, "Invalid order id");
  const ownerFilter = userId ? { user: userId } : {};
  const order = await Order.findOne({ _id: orderId, ...ownerFilter });
  // 404 (not 403) for someone else's order: don't reveal that it exists.
  if (!order) throw new ApiError(404, "Order not found");
  if (!CANCELLABLE_STATUSES.includes(order.orderStatus)) {
    throw new ApiError(
      409,
      order.orderStatus === ORDER_STATUS.CANCELLED
        ? "This order is already cancelled"
        : `This order can't be cancelled: it is ${order.orderStatus.toLowerCase()}`
    );
  }
  const entry = historyEntry(ORDER_STATUS.CANCELLED, `Cancelled by ${cancelledBy}`);

  if (order.paymentStatus !== "paid") {
    // Nothing was charged and no stock was taken. The condition on
    // paymentStatus means a payment completing at the same moment wins.
    const updated = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: { $ne: "paid" }, orderStatus: { $in: CANCELLABLE_STATUSES } },
      {
        $set: { orderStatus: ORDER_STATUS.CANCELLED, paymentStatus: "expired", cancelledAt: new Date() },
        $push: { statusHistory: entry },
      },
      { returnDocument: "after" }
    );
    if (!updated) throw new ApiError(409, "This order changed just now. Please refresh and try again.");
    return updated;
  }

  const cancelled = await runInTransaction(async (session) => {
    // Atomic claim, like payment: only one request can move this order to
    // Cancelled, so stock is put back exactly once even on a double click.
    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: "paid", orderStatus: { $in: CANCELLABLE_STATUSES } },
      {
        $set: { orderStatus: ORDER_STATUS.CANCELLED, cancelledAt: new Date(), refundStatus: "pending" },
        $push: { statusHistory: entry },
      },
      { returnDocument: "after", session }
    );
    if (!claimed) return null;
    for (const item of claimed.orderItems) {
      // A product deleted since then simply matches nothing.
      await Product.updateOne(
        { _id: item.product },
        { $inc: { quantity: item.quantity, sold: -item.quantity } },
        { session }
      );
    }
    return claimed;
  });
  if (!cancelled) throw new ApiError(409, "This order changed just now. Please refresh and try again.");
  sendOrderCancelled(cancelled._id); // not awaited, see completePayment
  return cancelled;
};

// Admin changes the status of a paid order (Processed, Shipped, ...).
const updateOrderStatus = async (orderId, status) => {
  if (!mongoose.isValidObjectId(orderId)) throw new ApiError(400, "Invalid order id");
  if (!ADMIN_SETTABLE_STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${ADMIN_SETTABLE_STATUSES.join(", ")}`);
  }
  if (status === ORDER_STATUS.CANCELLED) return cancelOrder(orderId, null, "store");

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, "Order not found");
  // Only paid orders move through fulfilment. Unpaid, cancelled and
  // refund-pending orders are controlled by the payment/cancel flows
  // (re-opening a cancelled order would sell stock that was already put back).
  const isPaid = !order.paymentStatus || order.paymentStatus === "paid";
  const closed = [ORDER_STATUS.CANCELLED, ORDER_STATUS.REFUND_PENDING].includes(order.orderStatus);
  if (!isPaid || closed) {
    throw new ApiError(409, "This order can't be updated: it is unpaid, cancelled or awaiting a refund");
  }
  if (order.orderStatus !== status) {
    order.orderStatus = status;
    order.statusHistory.push(historyEntry(status));
    await order.save();
  }
  return order;
};

// Admin confirms the money was returned (after refunding in Razorpay).
const markRefunded = async (orderId) => {
  if (!mongoose.isValidObjectId(orderId)) throw new ApiError(400, "Invalid order id");
  const order = await Order.findOneAndUpdate(
    { _id: orderId, refundStatus: "pending" },
    { $set: { refundStatus: "refunded", refundedAt: new Date() }, $push: { statusHistory: historyEntry("Refunded") } },
    { returnDocument: "after" }
  );
  if (!order) {
    if (!(await Order.exists({ _id: orderId }))) throw new ApiError(404, "Order not found");
    throw new ApiError(409, "This order has no refund pending");
  }
  return order;
};

module.exports = {
  ORDER_STATUS,
  CANCELLABLE_STATUSES,
  createCheckoutOrder,
  previewCartTotals,
  cancelOrder,
  updateOrderStatus,
  markRefunded,
  verifyPayment,
  handleWebhookEvent,
  isValidPaymentSignature,
};
