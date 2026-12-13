import React, { useEffect, useMemo, useRef, useState } from "react";
import ReactStars from "react-rating-stars-component";
import BreadCrumb from "../components/BreadCrumb";
import Meta from "../components/Meta";
import ProductCard from "../components/ProductCard";
import ReactImageZoom from "react-image-zoom";
import { flyToCart } from "../utils/motion";
import Color from "../components/Color";
import { AiOutlineHeart, AiFillHeart } from "react-icons/ai";
import { useLocation, useNavigate } from "react-router-dom";
import Container from "../components/Container";
import { useDispatch, useSelector } from "react-redux";
import {
  addRating,
  addToWishlist,
  getAProduct,
  getAllProducts,
} from "../features/products/productSlilce";
import { ProductPageSkeleton } from "../components/Skeleton";
import { BsLink45Deg, BsTruck, BsBoxSeam } from "react-icons/bs";
import { toast } from "react-toastify";
import { addProdToCart, getUserCart, getuserProductWishlist } from "../features/user/userSlice";
import { toSafeHtml } from "../utils/sanitizeHtml";
import { getProductImage } from "../utils/productImage";
import api, { getStoredUser } from "../utils/axiosConfig";

const SingleProduct = () => {
  const [color, setColor] = useState(null);

  const [quantity, setQuantity] = useState(1);
  const location = useLocation();
  const navigate = useNavigate();
  const getProductId = location.pathname.split("/")[2];
  const dispatch = useDispatch();
  const productState = useSelector((state) => state?.product?.singleproduct);
  const productsState = useSelector((state) => state?.product?.product);
  const cartState = useSelector((state) => state?.auth?.cartProducts);
  const wishlistState = useSelector((state) => state?.auth?.wishlist?.wishlist);

  const isLoggedIn = Boolean(getStoredUser()?.token);

  // Re-run when the id in the URL changes: clicking another product on this
  // page (e.g. in "Popular Products") used to keep showing the old one.
  useEffect(() => {
    dispatch(getAProduct(getProductId));
    if (isLoggedIn) dispatch(getUserCart());
    dispatch(getAllProducts());
  }, [getProductId, isLoggedIn, dispatch]);

  // Derived from the cart instead of an effect with no dependency list, which
  // ran after every render and never switched back to false (B21).
  const alreadyAdded = useMemo(
    () => (cartState || []).some((item) => item?.productId?._id === getProductId),
    [cartState, getProductId]
  );

  const addButtonRef = useRef(null);
  const uploadCart = () => {
    if (color === null) {
      toast.error("Please choose Color");
    } else {
      // Go to the cart only after the server has accepted the item. (Before,
      // navigate was passed as a second argument to dispatch, so it ran at once
      // even if adding failed, e.g. because the product was out of stock.)
      dispatch(
        addProdToCart({
          productId: productState?._id,
          quantity,
          color,
        })
      )
        .unwrap()
        // A dot flies from the button to the cart icon, then we open the cart.
        .then(() => flyToCart(addButtonRef.current))
        .then(() => navigate("/cart"))
        .catch(() => {}); // the error toast is shown by the slice
    }
  };
  const props = {
    width: 594,
    height: 600,
    zoomWidth: 600,

    img: getProductImage(productState),
  };

  // Only customers with a DELIVERED order containing this product may review it.
  // The backend enforces this (403); here we only decide what to show:
  // "unknown" while checking, then true/false. Logged-out users see a login hint.
  const [canReview, setCanReview] = useState(null);
  useEffect(() => {
    if (!isLoggedIn || !getProductId) return;
    let cancelled = false;
    api
      .get("user/getmyorders")
      .then((res) => {
        const orders = res.data?.orders || [];
        const bought = orders.some(
          (order) =>
            order.orderStatus === "Delivered" &&
            order.orderItems?.some((item) => (item.product?._id || item.product) === getProductId)
        );
        if (!cancelled) setCanReview(bought);
      })
      .catch(() => !cancelled && setCanReview(false));
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, getProductId]);
  const myReview = productState?.ratings?.find(
    (r) => (r.postedby?._id || r.postedby) === getStoredUser()?._id
  );
  const copyToClipboard = (text) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => toast.success("Link copied"))
      .catch(() => toast.error("Couldn't copy the link"));
  };
  // B21: the old loop only saved the list when it met a NON-popular product,
  // and re-ran on the wrong state, so the section was often empty or stale.
  const popularProduct = useMemo(
    () =>
      (productsState || []).filter(
        (item) => item?.tags === "popular" && item?._id !== getProductId
      ),
    [productsState, getProductId]
  );

  const [star, setStar] = useState(null);
  const [comment, setComment] = useState(null);
  // The heart used to only flip a local flag; it now really adds/removes the
  // product from the wishlist (the same API the product cards use).
  const inWishlist = (wishlistState || []).some((item) => item?._id === getProductId);
  const toggleWishlist = () => {
    if (!isLoggedIn) {
      toast.info("Log in to save products to your wishlist");
      return;
    }
    dispatch(addToWishlist(getProductId))
      .unwrap()
      .then(() => dispatch(getuserProductWishlist()))
      .catch(() => {});
  };
  useEffect(() => {
    if (isLoggedIn) dispatch(getuserProductWishlist());
  }, [isLoggedIn, dispatch]);

  // The zoom widget has a fixed pixel size, so on small screens show a plain image.
  const isWideScreen = typeof window !== "undefined" && window.matchMedia("(min-width: 992px)").matches;
  const isLoaded = productState?._id === getProductId;
  const inStock = Number(productState?.quantity) > 0;

  const addRatingToProduct = () => {
    if (star === null) {
      toast.error("Please add star rating");
      return false;
    } else if (!comment?.trim()) {
      toast.error("Please Write Review About the Product");
      return false;
    } else {
      // Reload the product (new average and review) once the rating is saved.
      dispatch(addRating({ star: star, comment: comment, prodId: getProductId }))
        .unwrap()
        .then(() => dispatch(getAProduct(getProductId)))
        .catch(() => {}); // the slice shows the error
    }
    return false;
  };

  return (
    <>
      <Meta title={productState?.title || "Product"} />
      <BreadCrumb title={productState?.title} />
      <Container class1="main-product-wrapper py-5 home-wrapper-2">
        {!isLoaded ? (
          <ProductPageSkeleton />
        ) : (
        <div className="row g-4">
          <div className="col-12 col-lg-6">
            <div className="main-product-image">
              <div>
                {isWideScreen ? (
                  <ReactImageZoom {...props} />
                ) : (
                  <img src={getProductImage(productState)} alt={productState?.title} className="w-100" style={{ aspectRatio: "1 / 1" }} />
                )}
              </div>
            </div>
            {productState?.images?.length > 1 && (
              <div className="other-product-images d-flex flex-wrap gap-15 mt-3">
                {productState.images.map((item, index) => (
                  <div key={item?.public_id || index}>
                    <img src={item?.url} className="img-fluid" alt={`${productState?.title} view ${index + 1}`} />
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="col-12 col-lg-6">
            <div className="main-product-details">
              <div className="border-bottom">
                <h3 className="title">{productState?.title}</h3>
              </div>
              <div className="border-bottom py-3">
                <p className="price">Rs. {Number(productState?.price || 0).toLocaleString("en-IN")}</p>
                <div className="d-flex align-items-center gap-10">
                  <ReactStars
                    // The widget only reads value when it first mounts (before the
                    // product has loaded); a changing key re-mounts it with the real average.
                    key={`top-${getProductId}-${productState?.totalrating ?? 0}`}
                    count={5}
                    size={22}
                    value={productState?.totalrating ?? 0}
                    edit={false}
                    color="#5b6475"
                    activeColor="#ffc94d"
                  />
                  <p className="mb-0 t-review">
                    ( {productState?.ratingCount ?? productState?.ratings?.length ?? 0} Reviews )
                  </p>
                </div>
                <a className="review-btn" href="#review">
                  Write a Review
                </a>
              </div>
              <div className=" py-3">
                <div className="d-flex gap-10 align-items-center my-2">
                  <h3 className="product-heading">Brand :</h3>
                  <p className="product-data">{productState?.brand}</p>
                </div>
                <div className="d-flex gap-10 align-items-center my-2">
                  <h3 className="product-heading">Category :</h3>
                  <p className="product-data">{productState?.category}</p>
                </div>
                <div className="d-flex gap-10 align-items-center my-2">
                  <h3 className="product-heading">Tags :</h3>
                  <p className="product-data">{productState?.tags}</p>
                </div>
                <div className="d-flex gap-10 align-items-center my-2">
                  <h3 className="product-heading">Availability :</h3>
                  <p className={`product-data fw-semibold ${inStock ? "text-success" : "text-danger"}`}>
                    {inStock ? "In stock" : "Out of stock"}
                  </p>
                </div>
                {/* <div className="d-flex gap-10 flex-column mt-2 mb-3">
                  <h3 className="product-heading">Size :</h3>
                  <div className="d-flex flex-wrap gap-15">
                    <span className="badge border border-1 bg-white text-dark border-secondary">
                      S
                    </span>
                    <span className="badge border border-1 bg-white text-dark border-secondary">
                      M
                    </span>
                    <span className="badge border border-1 bg-white text-dark border-secondary">
                      XL
                    </span>
                    <span className="badge border border-1 bg-white text-dark border-secondary">
                      XXL
                    </span>
                  </div>
                </div> */}
                {alreadyAdded === false && (
                  <div className="d-flex gap-10 flex-column mt-2 mb-3">
                    <h3 className="product-heading">Color :</h3>
                    <Color
                      setColor={setColor}
                      colorData={productState?.color}
                    />
                  </div>
                )}

                <div className="d-flex flex-wrap align-items-center gap-15 mt-3 mb-3">
                  {alreadyAdded === false && (
                    <div className="d-flex align-items-center gap-10">
                      <label htmlFor="product-qty" className="product-heading">
                        Quantity
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        className="form-control"
                        style={{ width: "80px" }}
                        id="product-qty"
                        onChange={(e) => setQuantity(e.target.value)}
                        value={quantity}
                      />
                    </div>
                  )}
                  <div className="d-flex align-items-center gap-10">
                    <button
                      ref={addButtonRef}
                      className="button border-0"
                      disabled={!alreadyAdded && !inStock}
                      // data-bs-toggle="modal"
                      // data-bs-target="#staticBackdrop"
                      type="button"
                      onClick={() => {
                        alreadyAdded ? navigate("/cart") : uploadCart();
                      }}
                    >
                      {alreadyAdded ? "Go to Cart" : "Add to Cart "}
                    </button>
                    <button
                      type="button"
                      className={`button button-ghost ${inWishlist ? "text-danger" : ""}`}
                      onClick={toggleWishlist}
                      aria-pressed={inWishlist}
                    >
                      {inWishlist ? <AiFillHeart aria-hidden="true" /> : <AiOutlineHeart aria-hidden="true" />}
                      {inWishlist ? "Saved" : "Wishlist"}
                    </button>
                  </div>
                </div>
                <div className="d-flex flex-column gap-10 my-3 p-3 rounded-3" style={{ background: "var(--surface-2)" }}>
                  <p className="product-data d-flex gap-10 align-items-start mb-0">
                    <BsTruck className="flex-shrink-0 mt-1" aria-hidden="true" />
                    <span>Free shipping and returns on all orders. Ships in 5-10 business days within India.</span>
                  </p>
                  <p className="product-data d-flex gap-10 align-items-start mb-0">
                    <BsBoxSeam className="flex-shrink-0 mt-1" aria-hidden="true" />
                    <span>Cancel any time before the order ships for a full refund.</span>
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-link p-0 d-inline-flex align-items-center gap-10"
                  onClick={() => copyToClipboard(window.location.href)}
                >
                  <BsLink45Deg aria-hidden="true" /> Copy product link
                </button>
              </div>
            </div>
          </div>
        </div>
        )}
      </Container>
      <Container class1="description-wrapper py-5 home-wrapper-2">
        <div className="row">
          <div className="col-12">
            <h4>Description</h4>
            <div className="bg-white p-3">
              <p
                dangerouslySetInnerHTML={{
                  __html: toSafeHtml(productState?.description),
                }}
              ></p>
            </div>
          </div>
        </div>
      </Container>
      <Container class1="reviews-wrapper home-wrapper-2">
        <div className="row">
          <div className="col-12">
            <h3 id="review">Reviews</h3>
            <div className="review-inner-wrapper">
              <div className="review-head d-flex justify-content-between align-items-end">
                <div>
                  <h4 className="mb-2">Customer Reviews</h4>
                  <div className="d-flex align-items-center gap-10">
                    <ReactStars
                      key={`avg-${getProductId}-${productState?.totalrating ?? 0}`}
                      count={5}
                      size={24}
                      value={productState?.totalrating ?? 0}
                      edit={false}
                      activeColor="#ffd700"
                    />
                    <p className="mb-0">
                      Based on {productState?.ratingCount ?? productState?.ratings?.length ?? 0}{" "}
                      {(productState?.ratingCount ?? productState?.ratings?.length) === 1 ? "Review" : "Reviews"}
                    </p>
                  </div>
                </div>
              </div>
              {!isLoggedIn ? (
                <p className="py-4 mb-0">
                  Please log in to review this product. Only customers who received it can leave a review.
                </p>
              ) : canReview === null ? null : !canReview ? (
                <p className="py-4 mb-0 text-muted">
                  Only customers who have received this product can review it.
                </p>
              ) : (
              <div className="review-form py-4">
                <h4>{myReview ? "Update your review" : "Write a Review"}</h4>

                <div>
                  <ReactStars
                    count={5}
                    size={24}
                    value={0}
                    edit={true}
                    activeColor="#ffd700"
                    onChange={(e) => {
                      setStar(e);
                    }}
                  />
                </div>
                <div>
                  <textarea
                    name=""
                    id=""
                    className="w-100 form-control"
                    cols="30"
                    rows="4"
                    placeholder="Comments"
                    onChange={(e) => {
                      setComment(e.target.value);
                    }}
                  ></textarea>
                </div>
                <div className="d-flex justify-content-end mt-3">
                  <button
                    onClick={addRatingToProduct}
                    className="button border-0"
                    type="button"
                  >
                    {myReview ? "Update Review" : "Submit Review"}
                  </button>
                </div>
              </div>
              )}
              <div className="reviews mt-4">
                {productState &&
                  productState.ratings?.map((item, index) => {
                    return (
                      <div className="review" key={item?._id || index}>
                        <div className="d-flex gap-10 align-items-center">
                          <h6 className="mb-0">
                            {item?.postedby?.firstname
                              ? `${item.postedby.firstname} ${item.postedby.lastname?.[0] || ""}`.trim()
                              : "Customer"}
                          </h6>
                          <ReactStars
                            count={5}
                            size={24}
                            value={item?.star}
                            edit={false}
                            activeColor="#ffd700"
                          />
                        </div>
                        {item?.verified && (
                          <span className="badge bg-success-subtle text-success border border-success">
                            ✓ Verified purchase
                          </span>
                        )}
                        <p className="mt-3">{item?.comment}</p>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      </Container>
      <Container class1="popular-wrapper py-5 home-wrapper-2">
        <div className="row">
          <div className="col-12">
            <h3 className="section-heading">Our Popular Products</h3>
          </div>
        </div>
        <div className="row stagger">
          <ProductCard data={popularProduct.slice(0, 4)} />
        </div>
      </Container>

      {/* <div
        className="modal fade"
        id="staticBackdrop"
        data-bs-backdrop="static"
        data-bs-keyboard="false"
        tabindex="-1"
        aria-labelledby="staticBackdropLabel"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered ">
          <div className="modal-content">
            <div className="modal-header py-0 border-0">
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              ></button>
            </div>
            <div className="modal-body py-0">
              <div className="d-flex align-items-center">
                <div className="flex-grow-1 w-50">
                  <img src={watch} className="img-fluid" alt="product imgae" />
                </div>
                <div className="d-flex flex-column flex-grow-1 w-50">
                  <h6 className="mb-3">Apple Watch</h6>
                  <p className="mb-1">Quantity: asgfd</p>
                  <p className="mb-1">Color: asgfd</p>
                  <p className="mb-1">Size: asgfd</p>
                </div>
              </div>
            </div>
            <div className="modal-footer border-0 py-0 justify-content-center gap-30">
              <button type="button" className="button" data-bs-dismiss="modal">
                View My Cart
              </button>
              <button type="button" className="button signup">
                Checkout
              </button>
            </div>
            <div className="d-flex justify-content-center py-3">
              <Link
                className="text-dark"
                to="/product"
                onClick={() => {
                  closeModal();
                }}
              >
                Continue To Shopping
              </Link>
            </div>
          </div>
        </div>
      </div> */}
    </>
  );
};

export default SingleProduct;
