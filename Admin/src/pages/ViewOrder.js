import React, { useEffect } from "react";
import { Table } from "antd";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { getaOrder } from "../features/auth/authSlice";
const columns = [
  {
    title: "SNo",
    dataIndex: "key",
  },
  {
    title: "Product Name",
    dataIndex: "name",
  },
  {
    title: "Brand",
    dataIndex: "brand",
  },
  {
    title: "Count",
    dataIndex: "count",
  },
  {
    title: "Color",
    dataIndex: "color",
  },
  {
    title: "Amount",
    dataIndex: "amount",
  },
];

const ViewOrder = () => {
  const location = useLocation();
  const orderId = location.pathname.split("/")[3];
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(getaOrder(orderId));
  }, [dispatch, orderId]);
  const orderState = useSelector((state) => state?.auth?.singleorder?.orders);
  const data1 = [];
  for (let i = 0; i < orderState?.orderItems?.length; i++) {
    data1.push({
      key: i + 1,
      name: orderState?.orderItems[i]?.product?.title,
      brand: orderState?.orderItems[i]?.product?.brand,
      count: orderState?.orderItems[i]?.quantity,
      amount: orderState?.orderItems[i]?.price * orderState?.orderItems[i]?.quantity,
      color: (
        <div className="col-3">
          <ul
            className="colors ps-0"
            style={{
              width: "30px",
              height: "30px",
              borderRadius: "50%",
              marginBottom: "10px",

              backgroundColor: orderState?.orderItems[i]?.color?.title,
            }}
          ></ul>
        </div>
      ),
    });
  }
  return (
    <div>
      <h3 className="mb-4 title">View Order</h3>
      {orderState && (
        <div className="row mb-4">
          <div className="col-md-4">
            <div className="bg-white p-3 rounded-3 h-100">
              <h5>Customer</h5>
              <p className="mb-1">
                {orderState.user?.firstname} {orderState.user?.lastname}
              </p>
              <p className="mb-1">{orderState.user?.email}</p>
              <p className="mb-0">{orderState.user?.mobile}</p>
            </div>
          </div>
          <div className="col-md-4">
            <div className="bg-white p-3 rounded-3 h-100">
              <h5>Payment</h5>
              <p className="mb-1">Items: Rs. {orderState.totalPrice - (orderState.shippingFee || 0)}</p>
              {orderState.coupon?.code && (
                <p className="mb-1 text-success">
                  Coupon {orderState.coupon.code} ({orderState.coupon.discount}%): - Rs. {orderState.coupon.amount}
                </p>
              )}
              <p className="mb-1">Shipping: Rs. {orderState.shippingFee || 0}</p>
              <p className="mb-1 fw-bold">Charged: Rs. {orderState.totalPriceAfterDiscount}</p>
              <p className="mb-0 small text-muted">
                Payment {orderState.paymentStatus || "paid"} · Status {orderState.orderStatus}
                {orderState.refundStatus && ` · Refund ${orderState.refundStatus}`}
              </p>
            </div>
          </div>
          <div className="col-md-4">
            <div className="bg-white p-3 rounded-3 h-100">
              <h5>Timeline</h5>
              {(orderState.statusHistory?.length
                ? orderState.statusHistory
                : [{ status: orderState.orderStatus, at: orderState.createdAt }]
              ).map((entry, index) => (
                <p key={index} className="mb-1 small">
                  <strong>{entry.status}</strong> · {new Date(entry.at).toLocaleString()}
                  {entry.note && <span className="text-muted"> ({entry.note})</span>}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}
      <div>
        <Table columns={columns} dataSource={data1} />
      </div>
    </div>
  );
};

export default ViewOrder;
