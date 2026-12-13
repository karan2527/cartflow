import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BiArrowBack } from "react-icons/bi";
import Container from "../components/Container";
import { useDispatch, useSelector } from "react-redux";
import { useFormik } from "formik";
import * as yup from "yup";
import { toast } from "react-toastify";
import api, { getErrorMessage, getStoredUser } from "../utils/axiosConfig";
import { getUserCart } from "../features/user/userSlice";
import { getProductImage } from "../utils/productImage";

// Display only: the server adds the same fee and computes the real total.
const SHIPPING_FEE = 100;

let shippingSchema = yup.object({
  firstname: yup.string().required("First Name is Required"),
  lastname: yup.string().required("Last Name is Required"),
  address: yup.string().required("Address Details are Required"),
  state: yup.string().required("State is Required"),
  city: yup.string().required("city is Required"),
  country: yup.string().required("country is Required"),
  pincode: yup
    .string()
    .required("Pincode is Required")
    .matches(/^\d{6}$/, "Pincode must be 6 digits"),
});

// Read the logged-in customer at the moment it is needed (the shared api
// client also reads the token per request, so it is never stale).
const getCustomer = () => getStoredUser();

const loadScript = (src) => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const Checkout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const cartState = useSelector((state) => state?.auth?.cartProducts);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  // Coupon: the code typed, and the server's prices once it is accepted.
  // The browser never works out the discount itself.
  const [couponInput, setCouponInput] = useState("");
  const [quote, setQuote] = useState(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    setIsApplyingCoupon(true);
    try {
      const { data } = await api.post("user/cart/apply-coupon", { coupon: couponInput });
      setQuote(data);
      toast.success(`Coupon ${data.coupon.code} applied: you save Rs. ${data.discountAmount}`);
    } catch (error) {
      setQuote(null);
      toast.error(getErrorMessage(error));
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setQuote(null);
    setCouponInput("");
  };
  const customer = getCustomer();

  // Subtotal shown to the user. It is display-only: the backend recalculates
  // the amount from current database prices and that is what gets charged.
  const totalAmount = useMemo(
    () =>
      (cartState || []).reduce(
        (sum, item) =>
          sum + Number(item?.quantity) * Number(item?.productId?.price ?? item?.price),
        0
      ),
    [cartState]
  );

  useEffect(() => {
    dispatch(getUserCart());
  }, [dispatch]);

  const formik = useFormik({
    initialValues: {
      firstname: customer?.firstname || "",
      lastname: customer?.lastname || "",
      address: "",
      state: "",
      city: "",
      country: "",
      pincode: "",
      other: "",
    },
    validationSchema: shippingSchema,
    // The address is passed straight to the handler. (Before, it went through
    // localStorage and a 300 ms setTimeout, which raced with the state update.)
    onSubmit: (values) => checkOutHandler(values),
  });

  const verifyPayment = async (response) => {
    try {
      await api.post(
        "user/order/paymentVerification",
        {
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        }
      );
      toast.success("Payment successful. Your order has been placed!");
      // The server has already emptied the cart; refresh the copy in Redux.
      dispatch(getUserCart());
      navigate("/my-orders");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const checkOutHandler = async (shippingInfo) => {
    if (isPlacingOrder) return;
    setIsPlacingOrder(true);

    const loaded = await loadScript("https://checkout.razorpay.com/v1/checkout.js");
    if (!loaded) {
      toast.error("Payment service failed to load. Please check your connection.");
      setIsPlacingOrder(false);
      return;
    }

    let result;
    try {
      // Only the address is sent. The server prices the cart itself.
      result = await api.post("user/order/checkout", {
        shippingInfo,
        couponCode: quote?.coupon?.code,
      });
    } catch (error) {
      toast.error(getErrorMessage(error));
      // e.g. the coupon expired or was used meanwhile: drop it so the totals
      // shown match what a retry would charge.
      if (quote) removeCoupon();
      setIsPlacingOrder(false);
      return;
    }

    const { amount, id: order_id, currency } = result.data.order;

    const options = {
      key: result.data.keyId, // Public key ID supplied by the backend from its env config
      amount: amount,
      currency: currency,
      name: "CartFlow",
      description: "Order payment",
      order_id: order_id,
      handler: verifyPayment,
      prefill: {
        name: [customer?.firstname, customer?.lastname].filter(Boolean).join(" "),
        email: customer?.email || "",
        contact: customer?.mobile || "",
      },
      theme: {
        color: "#61dafb",
      },
      modal: {
        // User closed the popup without paying: the order stays "Pending Payment".
        ondismiss: () => setIsPlacingOrder(false),
      },
    };

    const paymentObject = new window.Razorpay(options);
    paymentObject.on("payment.failed", (response) => {
      toast.error(response?.error?.description || "Payment failed. Please try again.");
      setIsPlacingOrder(false);
    });
    paymentObject.open();
  };
  return (
    <>
      <Container class1="checkout-wrapper py-5 home-wrapper-2">
        <div className="row g-4">
          <div className="col-12 col-lg-7">
            <div className="checkout-left-data order-panel">
              <h3 className="website-name">CartFlow</h3>
              <nav
                style={{ "--bs-breadcrumb-divider": ">" }}
                aria-label="breadcrumb"
              >
                <ol className="breadcrumb">
                  <li className="breadcrumb-item">
                    <Link className="text-dark total-price" to="/cart">
                      Cart
                    </Link>
                  </li>
                  &nbsp; /&nbsp;
                  <li
                    className="breadcrumb-ite total-price active"
                    aria-current="page"
                  >
                    Information
                  </li>
                  &nbsp; /
                  <li className="breadcrumb-item total-price active">
                    Shipping
                  </li>
                  &nbsp; /
                  <li
                    className="breadcrumb-item total-price active"
                    aria-current="page"
                  >
                    Payment
                  </li>
                </ol>
              </nav>
              <h4 className="title total">Contact Information</h4>
              <p className="user-details total">
                {customer
                  ? `${customer.firstname || ""} ${customer.lastname || ""} (${customer.email || ""})`
                  : ""}
              </p>
              <h4 className="mb-3">Shipping Address</h4>
              <form
                onSubmit={formik.handleSubmit}
                action=""
                className="d-flex gap-15 flex-wrap justify-content-between"
              >
                <div className="w-100">
                  <select
                    className="form-control form-select"
                    id=""
                    name="country"
                    value={formik.values.country}
                    onChange={formik.handleChange("country")}
                    onBlur={formik.handleChange("country")}
                  >
                    <option value="" selected disabled>
                      Select Country
                    </option>
                    <option value="India">India</option>
                  </select>
                  <div className="error ms-2 my-1">
                    {formik.touched.country && formik.errors.country}
                  </div>
                </div>
                <div className="flex-grow-1">
                  <input
                    type="text"
                    placeholder="First Name"
                    className="form-control"
                    name="firstname"
                    value={formik.values.firstname}
                    onChange={formik.handleChange("firstname")}
                    onBlur={formik.handleBlur("firstname")}
                  />
                  <div className="error ms-2 my-1">
                    {formik.touched.firstname && formik.errors.firstname}
                  </div>
                </div>
                <div className="flex-grow-1">
                  <input
                    type="text"
                    placeholder="Last Name"
                    className="form-control"
                    name="lastname"
                    value={formik.values.lastname}
                    onChange={formik.handleChange("lastname")}
                    onBlur={formik.handleBlur("lastname")}
                  />
                  <div className="error ms-2 my-1">
                    {formik.touched.lastname && formik.errors.lastname}
                  </div>
                </div>
                <div className="w-100">
                  <input
                    type="text"
                    placeholder="Address"
                    className="form-control"
                    name="address"
                    value={formik.values.address}
                    onChange={formik.handleChange("address")}
                    onBlur={formik.handleBlur("address")}
                  />
                  <div className="error ms-2 my-1">
                    {formik.touched.address && formik.errors.address}
                  </div>
                </div>
                <div className="w-100">
                  <input
                    type="text"
                    placeholder="Apartment, Suite ,etc"
                    className="form-control"
                    name="other"
                    value={formik.values.other}
                    onChange={formik.handleChange("other")}
                    onBlur={formik.handleBlur("other")}
                  />
                </div>
                <div className="flex-grow-1">
                  <input
                    type="text"
                    placeholder="City"
                    className="form-control"
                    name="city"
                    value={formik.values.city}
                    onChange={formik.handleChange("city")}
                    onBlur={formik.handleBlur("city")}
                  />
                  <div className="error ms-2 my-1">
                    {formik.touched.city && formik.errors.city}
                  </div>
                </div>
                <div className="flex-grow-1">
                  <select
                    className="form-control form-select"
                    id=""
                    name="state"
                    value={formik.values.state}
                    onChange={formik.handleChange("state")}
                    onBlur={formik.handleChange("state")}
                  >
                    <option value="" selected disabled>
                      Select State
                    </option>
                    <option value="Gujarat">Gujarat</option>
                  </select>
                  <div className="error ms-2 my-1">
                    {formik.touched.state && formik.errors.state}
                  </div>
                </div>
                <div className="flex-grow-1">
                  <input
                    type="text"
                    placeholder="Pincode"
                    className="form-control"
                    name="pincode"
                    value={formik.values.pincode}
                    onChange={formik.handleChange("pincode")}
                    onBlur={formik.handleBlur("pincode")}
                  />
                  <div className="error ms-2 my-1">
                    {formik.touched.pincode && formik.errors.pincode}
                  </div>
                </div>
                <div className="w-100">
                  <div className="d-flex justify-content-between align-items-center">
                    <Link to="/cart" className="text-dark">
                      <BiArrowBack className="me-2" />
                      Return to Cart
                    </Link>
                    <Link to="/cart" className="button">
                      Continue to Shipping
                    </Link>
                    <button
                      className="button"
                      type="submit"
                      disabled={isPlacingOrder}
                    >
                      {isPlacingOrder ? "Processing..." : "Place Order"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
          <div className="col-12 col-lg-5">
            <div className="checkout-summary" style={{ position: "sticky", top: "calc(var(--header-h) + 16px)" }}>
            <h4 className="title mb-3">Order summary</h4>
            <div className="border-bottom pb-3">
              {cartState &&
                cartState?.map((item, index) => {
                  return (
                    <div
                      key={index}
                      className="d-flex gap-10 mb-2 align-align-items-center"
                    >
                      <div className="w-75 d-flex gap-10">
                        <div className="w-25 position-relative">
                          <span
                            style={{ top: "-8px", right: "-8px", background: "var(--accent)", color: "var(--on-accent)" }}
                            className="badge rounded-pill position-absolute"
                            // quantity bubble on the thumbnail
                            aria-label={`Quantity ${item?.quantity}`}
                          >
                            {item?.quantity}
                          </span>
                          <img
                            src={getProductImage(item?.productId)}
                            width={72}
                            height={72}
                            style={{ objectFit: "contain", background: "#f4f5f7", borderRadius: 10 }}
                            alt=""
                          />
                        </div>
                        <div>
                          <h5 className="total-price">
                            {item?.productId?.title}
                          </h5>
                          <p className="total-price">{item?.color?.title}</p>
                        </div>
                      </div>
                      <div className="flex-grow-1">
                        <h5 className="total">
                          Rs. {(item?.productId?.price ?? item?.price) * item?.quantity}
                        </h5>
                      </div>
                    </div>
                  );
                })}
            </div>
            <div className="border-bottom py-3">
              {quote?.coupon ? (
                <div className="d-flex justify-content-between align-items-center">
                  <p className="mb-0">
                    Coupon <strong>{quote.coupon.code}</strong> ({quote.coupon.discount}% off)
                  </p>
                  <button type="button" className="btn btn-link p-0" onClick={removeCoupon}>
                    Remove
                  </button>
                </div>
              ) : (
                <div className="d-flex gap-10">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Coupon code"
                    aria-label="Coupon code"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        applyCoupon();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="button border-0"
                    onClick={applyCoupon}
                    disabled={isApplyingCoupon || !couponInput.trim()}
                  >
                    {isApplyingCoupon ? "Applying..." : "Apply"}
                  </button>
                </div>
              )}
            </div>
            <div className="border-bottom py-4">
              <div className="d-flex justify-content-between align-items-center">
                <p className="total">Subtotal</p>
                <p className="total-price">
                  Rs. {quote ? quote.itemsTotal : totalAmount || "0"}
                </p>
              </div>
              {quote?.coupon && (
                <div className="d-flex justify-content-between align-items-center">
                  <p className="total">Discount</p>
                  <p className="total-price text-success">- Rs. {quote.discountAmount}</p>
                </div>
              )}
              <div className="d-flex justify-content-between align-items-center">
                <p className="mb-0 total">Shipping</p>
                <p className="mb-0 total-price">Rs. {quote ? quote.shippingFee : SHIPPING_FEE}</p>
              </div>
            </div>
            <div className="d-flex justify-content-between align-items-center border-bootom py-4">
              <h4 className="total">Total</h4>
              <h5 className="total-price">
                Rs.{" "}
                {quote
                  ? quote.totalPriceAfterDiscount
                  : totalAmount
                  ? totalAmount + SHIPPING_FEE
                  : "0"}
              </h5>
            </div>
            </div>
          </div>
        </div>
      </Container>
    </>
  );
};

export default Checkout;
