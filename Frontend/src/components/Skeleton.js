import React from "react";

// Grey shimmering placeholders shown while data loads, shaped like the
// content that will replace them, so the layout doesn't jump.
export const ProductGridSkeleton = ({ count = 8, className = "product-grid cols-3" }) => (
  <div className={className} aria-busy="true" aria-label="Loading products">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="product-card" aria-hidden="true">
        <span className="skeleton" style={{ aspectRatio: "1 / 1", width: "100%" }} />
        <span className="skeleton mt-3" style={{ height: 12, width: "40%" }} />
        <span className="skeleton mt-2" style={{ height: 16, width: "90%" }} />
        <span className="skeleton mt-2" style={{ height: 20, width: "35%" }} />
      </div>
    ))}
  </div>
);

export const LinesSkeleton = ({ lines = 4, height = 18 }) => (
  <div aria-busy="true" aria-label="Loading">
    {Array.from({ length: lines }, (_, i) => (
      <span key={i} className="skeleton mb-3" style={{ height, width: `${90 - i * 12}%` }} />
    ))}
  </div>
);

export const ProductPageSkeleton = () => (
  <div className="row g-4" aria-busy="true" aria-label="Loading product">
    <div className="col-12 col-lg-6">
      <span className="skeleton" style={{ aspectRatio: "1 / 1", width: "100%", borderRadius: 20 }} />
    </div>
    <div className="col-12 col-lg-6">
      <span className="skeleton mb-3" style={{ height: 32, width: "80%" }} />
      <span className="skeleton mb-4" style={{ height: 28, width: "30%" }} />
      <LinesSkeleton lines={6} />
    </div>
  </div>
);
