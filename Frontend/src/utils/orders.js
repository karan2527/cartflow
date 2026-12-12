import api from "./axiosConfig";

// Mirrors the backend rule (services/orderService.js) only to decide whether
// to SHOW the Cancel button. The backend checks it again and has the final say.
export const CANCELLABLE_STATUSES = ["Pending Payment", "Payment Failed", "Ordered", "Processed"];

export const canCancel = (order) => CANCELLABLE_STATUSES.includes(order?.orderStatus);

export const cancelOrderRequest = (orderId) => api.put(`user/order/${orderId}/cancel`);

export const formatDate = (value) =>
  value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "";

export const rupees = (amount) => `Rs. ${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

// Badge colour per status (Bootstrap classes).
export const statusBadge = (status) =>
  ({
    Delivered: "bg-success",
    Cancelled: "bg-secondary",
    "Refund Pending": "bg-warning text-dark",
    "Payment Failed": "bg-danger",
    "Pending Payment": "bg-warning text-dark",
  })[status] || "bg-primary";
