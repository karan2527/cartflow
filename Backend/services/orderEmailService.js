const Order = require("../models/orderModel");
const sendEmail = require("../controller/emailCtrl");

// Order emails. These are called WITHOUT await from the payment and cancel
// flows, so they must never throw: any error is caught and logged here. A
// customer's payment must not fail just because the mail server is down.

// Names and addresses come from customers; escape them so they can't inject
// HTML (links, images, fake content) into an email we send.
const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

const rupees = (amount) => `Rs. ${Number(amount || 0).toFixed(2)}`;

const loadOrderForEmail = (orderId) =>
  Order.findById(orderId).populate("user", "firstname email").populate("orderItems.product", "title");

const itemsTable = (order) =>
  order.orderItems
    .map(
      (item) =>
        `<tr><td>${escapeHtml(item.product?.title || "Product")}</td><td>${item.quantity}</td><td>${rupees(item.price * item.quantity)}</td></tr>`
    )
    .join("");

const orderSummaryHtml = (order) => `
  <table cellpadding="6" style="border-collapse:collapse">
    <tr><th align="left">Item</th><th>Qty</th><th>Price</th></tr>
    ${itemsTable(order)}
  </table>
  <p>Shipping: ${rupees(order.shippingFee)}<br/>
  ${order.coupon?.code ? `Coupon ${escapeHtml(order.coupon.code)}: -${rupees(order.coupon.amount)}<br/>` : ""}
  <strong>Total paid: ${rupees(order.totalPriceAfterDiscount)}</strong></p>`;

const send = async (orderId, buildMessage) => {
  try {
    if (!process.env.MAIL_ID || !process.env.MP) {
      console.warn(`Order email for ${orderId} skipped: MAIL_ID/MP not configured`);
      return false;
    }
    const order = await loadOrderForEmail(orderId);
    if (!order?.user?.email) return false;
    const { subject, html, text } = buildMessage(order);
    await sendEmail({ to: order.user.email, subject, text, htm: html });
    return true;
  } catch (error) {
    console.error(`Order email for ${orderId} failed:`, error.message);
    return false;
  }
};

const sendOrderConfirmation = (orderId) =>
  send(orderId, (order) => ({
    subject: `Order confirmed #${order._id}`,
    text: `Thanks for your order! Order #${order._id}, total ${rupees(order.totalPriceAfterDiscount)}.`,
    html: `<p>Hi ${escapeHtml(order.user.firstname)},</p>
      <p>Thanks for your order! We have received your payment.</p>
      <p>Order <strong>#${order._id}</strong></p>
      ${orderSummaryHtml(order)}
      <p>Delivering to: ${escapeHtml(order.shippingInfo.address)}, ${escapeHtml(order.shippingInfo.city)} ${escapeHtml(order.shippingInfo.pincode)}</p>`,
  }));

const sendOrderCancelled = (orderId) =>
  send(orderId, (order) => ({
    subject: `Order cancelled #${order._id}`,
    text: `Your order #${order._id} was cancelled. A refund of ${rupees(order.totalPriceAfterDiscount)} will be processed.`,
    html: `<p>Hi ${escapeHtml(order.user.firstname)},</p>
      <p>Your order <strong>#${order._id}</strong> has been cancelled.</p>
      ${orderSummaryHtml(order)}
      <p>The amount of ${rupees(order.totalPriceAfterDiscount)} will be refunded to your original payment method within 5-7 working days.</p>`,
  }));

module.exports = { sendOrderConfirmation, sendOrderCancelled, escapeHtml };
