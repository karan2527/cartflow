import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Container from "../components/Container";
import BreadCrumb from "../components/BreadCrumb";
import Meta from "../components/Meta";
import api, { getErrorMessage } from "../utils/axiosConfig";
import { getProductImage } from "../utils/productImage";
import { LinesSkeleton } from "../components/Skeleton";
import { canCancel, cancelOrderRequest, formatDate, rupees, statusBadge } from "../utils/orders";

// One order of the logged-in customer. The API only returns orders that belong
// to this user (any other id gives 404), so ids in the URL can't be used to
// read someone else's order.
const OrderDetail = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  const loadOrder = useCallback(() => {
    api
      .get(`user/order/${id}`)
      .then((res) => {
        setOrder(res.data);
        setError("");
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancel = async () => {
    const paid = order.paymentStatus === "paid";
    if (!window.confirm(paid ? "Cancel this order? The full amount will be refunded." : "Cancel this order?")) return;
    setIsCancelling(true);
    try {
      const res = await cancelOrderRequest(order._id);
      setOrder((current) => ({ ...current, ...res.data, orderItems: current.orderItems }));
      toast.success(paid ? "Order cancelled. Your refund is being processed." : "Order cancelled.");
    } catch (err) {
      toast.error(getErrorMessage(err));
      loadOrder();
    } finally {
      setIsCancelling(false);
    }
  };

  if (error) {
    return (
      <Container class1="cart-wrapper home-wrapper-2 py-5">
        <div className="text-center py-5">
          <h5>{error}</h5>
          <Link to="/my-orders" className="button d-inline-block mt-3">
            Back to my orders
          </Link>
        </div>
      </Container>
    );
  }
  if (!order) {
    return (
      <Container class1="cart-wrapper home-wrapper-2 py-5">
        <div className="order-panel">
          <LinesSkeleton lines={6} />
        </div>
      </Container>
    );
  }

  const itemsTotal = order.orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  // Orders placed before the timeline existed only have their creation date.
  const history = order.statusHistory?.length
    ? order.statusHistory
    : [{ status: order.orderStatus, at: order.createdAt }];
  const address = order.shippingInfo;

  return (
    <>
      <Meta title={`Order #${order._id.slice(-8).toUpperCase()}`} />
      <BreadCrumb title="Order details" />
      <Container class1="cart-wrapper home-wrapper-2 py-5">
        <div className="d-flex flex-wrap gap-15 justify-content-between align-items-center mb-4">
          <div>
            <h4 className="mb-1">Order #{order._id.slice(-8).toUpperCase()}</h4>
            <p className="mb-0 text-muted">Placed {formatDate(order.createdAt)}</p>
          </div>
          <div className="d-flex align-items-center gap-10">
            <span className={`badge fs-6 ${statusBadge(order.orderStatus)}`}>{order.orderStatus}</span>
            {canCancel(order) && (
              <button type="button" className="btn btn-outline-danger" disabled={isCancelling} onClick={handleCancel}>
                {isCancelling ? "Cancelling..." : "Cancel order"}
              </button>
            )}
          </div>
        </div>

        <div className="row g-3">
          <div className="col-12 col-lg-8">
            <div className="order-panel mb-3">
              <h5>Items</h5>
              {order.orderItems.map((item, index) => (
                <div key={index} className="d-flex align-items-center gap-15 border-bottom py-2">
                  <img src={getProductImage(item.product)} alt="" className="order-item-img" />
                  <div className="flex-grow-1">
                    {item.product ? (
                      <Link to={`/product/${item.product._id}`}>{item.product.title}</Link>
                    ) : (
                      <span className="text-muted">Product no longer available</span>
                    )}
                    <div className="small text-muted">
                      Qty {item.quantity}
                      {item.color?.title && (
                        <>
                          {" · Colour "}
                          <span
                            className="d-inline-block rounded-circle align-middle"
                            style={{ width: 12, height: 12, background: item.color.title }}
                            title={item.color.title}
                          ></span>
                        </>
                      )}
                    </div>
                  </div>
                  <strong>{rupees(item.price * item.quantity)}</strong>
                </div>
              ))}
            </div>

            <div className="order-panel">
              <h5>Order timeline</h5>
              <ol className="timeline mt-3">
                {history.map((entry, index) => (
                  <li key={index} style={{ animationDelay: `${index * 0.08}s` }}>
                    <strong>{entry.status}</strong>
                    {entry.note && <span className="text-muted"> · {entry.note}</span>}
                    <time dateTime={entry.at}>{formatDate(entry.at)}</time>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="col-12 col-lg-4">
            <div className="order-panel mb-3">
              <h5>Payment</h5>
              <div className="d-flex justify-content-between"><span>Items</span><span>{rupees(itemsTotal)}</span></div>
              {order.coupon?.code && (
                <div className="d-flex justify-content-between text-success">
                  <span>Coupon {order.coupon.code} ({order.coupon.discount}%)</span>
                  <span>- {rupees(order.coupon.amount)}</span>
                </div>
              )}
              <div className="d-flex justify-content-between"><span>Shipping</span><span>{rupees(order.shippingFee)}</span></div>
              <hr />
              <div className="d-flex justify-content-between fw-bold">
                <span>{order.paymentStatus === "paid" ? "Paid" : "Total"}</span>
                <span>{rupees(order.totalPriceAfterDiscount)}</span>
              </div>
              <p className="small text-muted mb-0 mt-2">
                Payment: {order.paymentStatus || "paid"}
                {order.refundStatus === "pending" && " · Refund in progress (5-7 working days)"}
                {order.refundStatus === "refunded" && ` · Refunded on ${formatDate(order.refundedAt)}`}
              </p>
            </div>
            <div className="order-panel">
              <h5>Delivery address</h5>
              <p className="mb-0">
                {address.firstname} {address.lastname}
                <br />
                {address.address}
                {address.other && (
                  <>
                    <br />
                    {address.other}
                  </>
                )}
                <br />
                {address.city}, {address.state} {address.pincode}
                {address.country && (
                  <>
                    <br />
                    {address.country}
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
        <Link to="/my-orders" className="d-inline-block mt-4">
          ← Back to my orders
        </Link>
      </Container>
    </>
  );
};

export default OrderDetail;
