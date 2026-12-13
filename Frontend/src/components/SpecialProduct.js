import React from "react";
import ReactStars from "react-rating-stars-component";
import { Link } from "react-router-dom";

const SpecialProduct = (props) => {
  const { title, brand, totalrating, price, sold = 0, quantity = 0, id, img } = props;
  // Share of the stock already sold. (The old bar used quantity/quantity + sold*100,
  // which is over 100% as soon as one item sells.)
  const soldPercent = sold + quantity > 0 ? Math.round((sold / (sold + quantity)) * 100) : 0;

  return (
    <div className="col-12 col-md-6 col-lg-4 mb-4">
      <div className="special-product-card h-100">
        <div className="d-flex gap-15 align-items-center">
          <Link to={"/product/" + id} className="flex-shrink-0" style={{ width: "42%" }} tabIndex={-1} aria-hidden="true">
            <img src={img} className="img-fluid w-100" alt="" style={{ aspectRatio: "1 / 1", objectFit: "contain" }} />
          </Link>
          <div className="special-product-content flex-grow-1" style={{ minWidth: 0 }}>
            <p className="text-uppercase small fw-semibold mb-1" style={{ color: "var(--accent-text)", letterSpacing: "0.06em" }}>
              {brand}
            </p>
            <h6 className="title text-truncate" title={title}>
              {title}
            </h6>
            <ReactStars key={`${id}-${totalrating}`} count={5} size={18} value={Number(totalrating) || 0} edit={false} color="#5b6475" activeColor="#ffc94d" />
            <p className="fw-bold fs-5 mb-2" style={{ color: "var(--heading)" }}>
              Rs. {Number(price || 0).toLocaleString("en-IN")}
            </p>
            <div className="mb-3">
              <div className="d-flex justify-content-between small text-muted mb-1">
                <span>{quantity} left</span>
                <span>{soldPercent}% sold</span>
              </div>
              <div
                className="progress"
                style={{ height: 6, background: "var(--surface-3)" }}
                role="progressbar"
                aria-label="Share of stock sold"
                aria-valuenow={soldPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="progress-bar" style={{ width: `${soldPercent}%`, background: "var(--accent)" }}></div>
              </div>
            </div>
            <Link className="button py-2 px-4" to={"/product/" + id}>
              View
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SpecialProduct;
