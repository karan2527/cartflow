import React, { useEffect } from "react";
import BreadCrumb from "../components/BreadCrumb";
import Meta from "../components/Meta";
import Container from "../components/Container";
import { useDispatch, useSelector } from "react-redux";
import { addToWishlist } from "../features/products/productSlilce";
import { getuserProductWishlist } from "../features/user/userSlice";
import { getProductImage } from "../utils/productImage";
import { Link } from "react-router-dom";
import { BsHeart, BsX } from "react-icons/bs";
import EmptyState from "../components/EmptyState";
const Wishlist = () => {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(getuserProductWishlist());
  }, [dispatch]);

  const wishlistState = useSelector((state) => state?.auth?.wishlist?.wishlist);
  const removeFromWishlist = (id) => {
    // Reload once the change is saved, not after a guessed 300 ms.
    dispatch(addToWishlist(id))
      .unwrap()
      .catch(() => {})
      .finally(() => dispatch(getuserProductWishlist()));
  };
  return (
    <>
      <Meta title={"Wishlist"} />
      <BreadCrumb title="Wishlist" />
      <Container class1="wishlist-wrapper home-wrapper-2 py-5">
        {wishlistState && wishlistState.length === 0 ? (
          <EmptyState
            icon={<BsHeart />}
            title="Your wishlist is empty"
            text="Tap the heart on any product to save it for later."
            actionLabel="Explore products"
            actionTo="/product"
          />
        ) : (
          <div className="row stagger">
            {(wishlistState || []).map((item) => (
              <div className="col-6 col-md-4 col-lg-3 mb-4" key={item?._id}>
                <div className="wishlist-card position-relative">
                  <button
                    type="button"
                    className="remove-btn position-absolute cross"
                    aria-label={`Remove ${item?.title} from wishlist`}
                    onClick={() => removeFromWishlist(item?._id)}
                  >
                    <BsX aria-hidden="true" />
                  </button>
                  <Link to={`/product/${item?._id}`} className="wishlist-card-image d-block">
                    <img src={getProductImage(item)} alt={item?.title} />
                  </Link>
                  <div className="pt-3 px-1">
                    <Link to={`/product/${item?._id}`}>
                      <h5 className="title">{item?.title}</h5>
                    </Link>
                    <h6 className="price mb-0">Rs. {Number(item?.price || 0).toLocaleString("en-IN")}</h6>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Container>
    </>
  );
};

export default Wishlist;
