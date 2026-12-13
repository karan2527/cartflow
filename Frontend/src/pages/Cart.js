import React, { useEffect, useState } from "react";
import BreadCrumb from "../components/BreadCrumb";
import Meta from "../components/Meta";
import { AiFillDelete } from "react-icons/ai";
import { Link } from "react-router-dom";
import Container from "../components/Container";
import { useDispatch, useSelector } from "react-redux";
import {
  deleteCartProduct,
  getUserCart,
  updateCartProduct,
} from "../features/user/userSlice";
import { getProductImage } from "../utils/productImage";
import EmptyState from "../components/EmptyState";
import { BsBag } from "react-icons/bs";

const Cart = () => {
  const dispatch = useDispatch();

  const [productupdateDetail, setProductupdateDetail] = useState(null);
  const [totalAmount, setTotalAmount] = useState(null);
  const userCartState = useSelector((state) => state.auth.cartProducts);

  useEffect(() => {
    dispatch(getUserCart());
  }, [dispatch]);

  // Reload the cart once the change has really been saved. (Before, it reloaded
  // after a guessed 200 ms, so a slow request showed the old quantity.)
  useEffect(() => {
    if (productupdateDetail !== null) {
      dispatch(
        updateCartProduct({
          cartItemId: productupdateDetail?.cartItemId,
          quantity: productupdateDetail?.quantity,
        })
      )
        .unwrap()
        .catch(() => {}) // the slice already shows the error toast
        .finally(() => dispatch(getUserCart()));
    }
  }, [productupdateDetail, dispatch]);

  const deleteACartProduct = (id) => {
    dispatch(deleteCartProduct({ id }))
      .unwrap()
      .catch(() => {})
      .finally(() => dispatch(getUserCart()));
  };

  // Recomputed from scratch so it drops to 0 when the last item is removed
  // (the old loop never ran for an empty cart and kept the previous total).
  useEffect(() => {
    const sum = (userCartState || []).reduce(
      (total, item) => total + Number(item.quantity) * item.price,
      0
    );
    setTotalAmount(sum);
  }, [userCartState]);

  return (
    <>
      <Meta title={"Cart"} />
      <BreadCrumb title="Cart" />
      <Container class1="cart-wrapper home-wrapper-2 py-5">
        {userCartState && userCartState.length === 0 ? (
          <EmptyState
            icon={<BsBag />}
            title="Your cart is empty"
            text="Find something you like and it will show up here."
            actionLabel="Start shopping"
            actionTo="/product"
          />
        ) : (
        <div className="row">
          <div className="col-12">
            <div className="cart-header py-3 d-flex justify-content-between align-items-center">
              <h4 className="cart-col-1">Product</h4>
              <h4 className="cart-col-2">Price</h4>
              <h4 className="cart-col-3">Quantity</h4>
              <h4 className="cart-col-4">Total</h4>
            </div>
            {userCartState &&
              userCartState?.map((item, index) => {
                return (
                  <div
                    key={index}
                    className="cart-data py-3 mb-2 d-flex justify-content-between align-items-center"
                  >
                    <div className="cart-col-1 gap-15 d-flex align-items-center">
                      <div className="w-25">
                        <img
                          src={getProductImage(item?.productId)}
                          className="img-fluid"
                          alt=""
                        />
                      </div>
                      <div className="w-75">
                        <Link to={`/product/${item?.productId?._id}`} className="d-block fw-semibold mb-1" style={{ color: "var(--heading)" }}>
                          {item?.productId?.title}
                        </Link>
                        <div className="d-flex align-items-center gap-10 small text-muted">
                          Colour
                          <span
                            className="d-inline-block rounded-circle border"
                            style={{ width: 16, height: 16, backgroundColor: item?.color?.title }}
                            title={item?.color?.title}
                          ></span>
                        </div>
                      </div>
                    </div>
                    <div className="cart-col-2">
                      <h5 className="price">Rs. {item?.price}</h5>
                    </div>
                    <div className="cart-col-3 d-flex align-items-center gap-15">
                      <div>
                        <label htmlFor={"card" + item?._id} className="visually-hidden">
                          Quantity
                        </label>
                        <input
                          className="form-control"
                          style={{ width: 80 }}
                          type="number"
                          name={"quantity" + item?._id}
                          min={1}
                          max={10}
                          id={"card" + item?._id}
                          value={item?.quantity}
                          onChange={(e) => {
                            setProductupdateDetail({
                              cartItemId: item?._id,
                              quantity: e.target.value,
                            });
                          }}
                        />
                      </div>
                      <div>
                        <button
                          type="button"
                          className="remove-btn"
                          aria-label={`Remove ${item?.productId?.title} from cart`}
                          onClick={() => deleteACartProduct(item?._id)}
                        >
                          <AiFillDelete aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <div className="cart-col-4">
                      <h5 className="price">
                        Rs. {item?.quantity * item?.price}
                      </h5>
                    </div>
                  </div>
                );
              })}
          </div>
          <div className="col-12 py-2 mt-4">
            <div className="cart-summary d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-15">
              <Link to="/product" className="button button-ghost">
                ← Continue shopping
              </Link>
              {(totalAmount !== null || totalAmount !== 0) && (
                <div className="d-flex flex-column align-items-md-end">
                  <h4>
                    SubTotal: Rs.{" "}
                    {!userCartState?.length ? 0 : totalAmount ? totalAmount : 0}
                  </h4>
                  <p className="text-muted">Shipping and coupons are applied at checkout</p>
                  <Link to="/checkout" className="button">
                    Checkout
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
        )}
      </Container>
    </>
  );
};

export default Cart;
