import React, { useEffect, useState } from "react";
import ReactStars from "react-rating-stars-component";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { addToWishlist } from "../features/products/productSlilce";
import { AiFillHeart, AiOutlineHeart } from "react-icons/ai";
import { getProductImage } from "../utils/productImage";
import { getuserProductWishlist } from "../features/user/userSlice";
import { onTiltMove, onTiltLeave } from "../utils/motion";
import { toast } from "react-toastify";

// With `grid` the parent (store page) lays the cards out in a CSS grid;
// without it each card is a responsive Bootstrap column.
const ProductCard = (props) => {
  const { grid, data } = props;
  const dispatch = useDispatch();

  const wishlistState = useSelector((state) => state?.auth?.wishlist?.wishlist);

  const [wishlist, setWishlist] = useState(wishlistState || []);

  useEffect(() => {
    setWishlist(wishlistState || []);
  }, [wishlistState]);

  const isProductInWishlist = (productId) => {
    return wishlist?.some((item) => item._id === productId);
  };

  const isLoggedIn = useSelector((state) => Boolean(state?.auth?.user?.token));

  // Flip the heart at once (optimistic), then reload the wishlist from the
  // server so the header count and every other card agree with it. If the
  // request fails, the reload also puts the heart back.
  const addToWish = (productId) => {
    if (!isLoggedIn) {
      toast.info("Log in to save products to your wishlist");
      return;
    }
    if (isProductInWishlist(productId)) {
      setWishlist(wishlist.filter((item) => item._id !== productId));
    } else {
      const product = data.find((item) => item._id === productId);
      setWishlist([...wishlist, product]);
    }
    dispatch(addToWishlist(productId))
      .unwrap()
      .catch(() => {})
      .finally(() => dispatch(getuserProductWishlist()));
  };

  const formatPrice = (price) => `Rs. ${Number(price || 0).toLocaleString("en-IN")}`;

  return (
    <>
      {data?.map((item) => {
        const isWishlist = isProductInWishlist(item._id);
        const hasAltImage = Boolean(item?.images?.[1]?.url);
        const productUrl = "/product/" + item?._id;
        return (
          <div key={item?._id} className={grid ? "" : "col-6 col-md-4 col-lg-3 mb-4"}>
            <div className="product-card position-relative" onPointerMove={onTiltMove} onPointerLeave={onTiltLeave}>
              <div className="wishlist-icon position-absolute">
                <button
                  type="button"
                  className={`wishlist-btn ${isWishlist ? "is-active" : ""}`}
                  onClick={() => addToWish(item?._id)}
                  aria-label={isWishlist ? `Remove ${item?.title} from wishlist` : `Add ${item?.title} to wishlist`}
                  aria-pressed={isWishlist}
                >
                  {isWishlist ? <AiFillHeart aria-hidden="true" /> : <AiOutlineHeart aria-hidden="true" />}
                </button>
              </div>

              <Link to={productUrl} className={`product-image ${hasAltImage ? "has-alt" : ""}`} tabIndex={-1} aria-hidden="true">
                <img src={getProductImage(item)} alt="" loading="lazy" />
                {hasAltImage && <img src={getProductImage(item, 1)} alt="" loading="lazy" />}
              </Link>
              <div className="product-details">
                <h6 className="brand">{item?.brand}</h6>
                <Link to={productUrl} className="product-link">
                  <h5 className="product-title" title={item?.title}>
                    {item?.title}
                  </h5>
                </Link>
                {grid === 12 && item?.description && (
                  <p className="description">{item.description.replace(/<[^>]+>/g, "").slice(0, 160)}</p>
                )}
                <ReactStars
                  // Re-mount per product/rating: the widget ignores value changes,
                  // so a card reused on another page would keep the old stars.
                  key={`${item?._id}-${item?.totalrating ?? 0}`}
                  count={5}
                  size={18}
                  value={item?.totalrating ?? 0}
                  edit={false}
                  color="#5b6475"
                  activeColor="#ffc94d"
                />
                <p className="price">{formatPrice(item?.price)}</p>
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
};

export default ProductCard;
