import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import Container from "../components/Container";
import BreadCrumb from "../components/BreadCrumb";
import Meta from "../components/Meta";
import { useDispatch, useSelector } from "react-redux";
import { getOrders } from "../features/user/userSlice";
import { getErrorMessage } from "../utils/axiosConfig";
import EmptyState from "../components/EmptyState";
import { LinesSkeleton } from "../components/Skeleton";
import { BsReceipt } from "react-icons/bs";
import { canCancel, cancelOrderRequest, formatDate, rupees, statusBadge } from "../utils/orders";

const Orders = () => {
  const dispatch = useDispatch();
  const orderState = useSelector((state) => state?.auth?.getorderedProduct?.orders);
  const isLoading = useSelector((state) => state?.auth?.isLoading);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    dispatch(getOrders());
  }, [dispatch]);

  const handleCancel = async (order) => {
    const paid = order.paymentStatus === "paid";
    const question = paid
      ? "Cancel this order? The full amount will be refunded to your original payment method."
      : "Cancel this order?";
    if (!window.confirm(question)) return;
    setCancellingId(order._id);
    try {
      await cancelOrderRequest(order._id);
      toast.success(paid ? "Order cancelled. Your refund is being processed." : "Order cancelled.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setCancellingId(null);
      dispatch(getOrders());
    }
  };

  return (
    <>
      <Meta title="My Orders" />
      <BreadCrumb title="My Orders" />
      <Container class1="cart-wrapper home-wrapper-2 py-5">
        {isLoading && !orderState ? (
          <div className="orders-card py-4">
            <LinesSkeleton lines={5} height={28} />
          </div>
        ) : !orderState?.length ? (
          <EmptyState
            icon={<BsReceipt />}
            title="No orders yet"
            text="When you place an order, you can track it here."
            actionLabel="Start shopping"
            actionTo="/product"
          />
        ) : (
          <div className="orders-card table-responsive">
            <table className="table align-middle mb-0" style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {orderState.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <Link to={`/my-orders/${order._id}`}>#{order._id.slice(-8).toUpperCase()}</Link>
                    </td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td>{order.orderItems?.reduce((n, i) => n + i.quantity, 0)}</td>
                    <td>{rupees(order.totalPriceAfterDiscount)}</td>
                    <td>
                      <span className={`badge ${statusBadge(order.orderStatus)}`}>{order.orderStatus}</span>
                      {order.refundStatus && (
                        <div className="small text-muted">
                          Refund {order.refundStatus === "refunded" ? "completed" : "in progress"}
                        </div>
                      )}
                    </td>
                    <td className="text-end">
                      <Link to={`/my-orders/${order._id}`} className="btn btn-sm btn-outline-dark me-2">
                        View details
                      </Link>
                      {canCancel(order) && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          disabled={cancellingId === order._id}
                          onClick={() => handleCancel(order)}
                        >
                          {cancellingId === order._id ? "Cancelling..." : "Cancel"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Container>
    </>
  );
};

export default Orders;
