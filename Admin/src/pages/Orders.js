import React, { useEffect, useState } from "react";
import { Table } from "antd";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { getOrders, markOrderRefunded, updateAOrder } from "../features/auth/authSlice";

// Statuses an admin can choose. The payment statuses (Pending Payment,
// Payment Failed, Refund Pending) are set only by the server.
const ADMIN_STATUSES = ["Ordered", "Processed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
// Once an order is in one of these, its status can't be changed here.
const LOCKED_STATUSES = ["Pending Payment", "Payment Failed", "Refund Pending", "Cancelled"];

const columns = [
  { title: "SNo", dataIndex: "key" },
  { title: "Customer", dataIndex: "name" },
  { title: "Order", dataIndex: "product" },
  { title: "Amount", dataIndex: "amount" },
  { title: "Date", dataIndex: "date" },
  { title: "Status", dataIndex: "action" },
  { title: "Refund", dataIndex: "refund" },
];

const formatMoney = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;

const Orders = () => {
  const dispatch = useDispatch();
  const [busyId, setBusyId] = useState(null);
  useEffect(() => {
    dispatch(getOrders());
  }, [dispatch]);
  const orderState = useSelector((state) => state?.auth?.orders?.orders);

  const reload = () => dispatch(getOrders());

  const updateOrderStatus = (order, status) => {
    if (
      status === "Cancelled" &&
      !window.confirm(
        "Cancel this order? Its items go back into stock and the customer's refund is marked as pending."
      )
    ) {
      reload(); // put the dropdown back to the real status
      return;
    }
    setBusyId(order._id);
    dispatch(updateAOrder({ id: order._id, status }))
      .unwrap()
      .then(() => toast.success(status === "Cancelled" ? "Order cancelled, stock restored" : "Order status changed"))
      .catch((message) => toast.error(message))
      .finally(() => {
        setBusyId(null);
        reload();
      });
  };

  const markRefunded = (order) => {
    if (!window.confirm("Have you refunded this payment in the Razorpay dashboard?")) return;
    setBusyId(order._id);
    dispatch(markOrderRefunded(order._id))
      .unwrap()
      .then(() => toast.success("Refund recorded"))
      .catch((message) => toast.error(message))
      .finally(() => {
        setBusyId(null);
        reload();
      });
  };

  const data1 = (orderState || []).map((order, i) => {
    const locked = LOCKED_STATUSES.includes(order.orderStatus);
    return {
      key: i + 1,
      name: `${order?.user?.firstname || ""} ${order?.user?.lastname || ""}`.trim() || "-",
      product: <Link to={`/admin/order/${order._id}`}>View Order</Link>,
      amount: (
        <>
          {formatMoney(order.totalPriceAfterDiscount ?? order.totalPrice)}
          {order.coupon?.code && (
            <div className="small text-muted">
              {order.coupon.code}: -{formatMoney(order.coupon.amount)}
            </div>
          )}
        </>
      ),
      date: new Date(order.createdAt).toLocaleString(),
      action: locked ? (
        <span className="badge bg-secondary">{order.orderStatus}</span>
      ) : (
        <select
          // key makes React re-create the select when the saved status
          // changes, so a refused change snaps back to the real value.
          key={`${order._id}-${order.orderStatus}`}
          defaultValue={order.orderStatus}
          disabled={busyId === order._id}
          aria-label="Order status"
          onChange={(e) => updateOrderStatus(order, e.target.value)}
          className="form-control form-select"
        >
          {ADMIN_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      ),
      refund:
        order.refundStatus === "pending" ? (
          <button
            type="button"
            className="btn btn-sm btn-outline-warning"
            disabled={busyId === order._id}
            onClick={() => markRefunded(order)}
          >
            Mark refunded
          </button>
        ) : order.refundStatus === "refunded" ? (
          <span className="badge bg-success">Refunded</span>
        ) : (
          "-"
        ),
    };
  });

  return (
    <div>
      <h3 className="mb-4 title">Orders</h3>
      <div>
        <Table columns={columns} dataSource={data1} />
      </div>
    </div>
  );
};

export default Orders;
