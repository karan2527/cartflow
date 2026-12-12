// Products and blogs can be saved without images (e.g. when an upload fails).
// Reading `images[0].url` directly then throws and crashes the whole page, so
// every image read goes through these helpers, which fall back to a local
// placeholder. Paths start with "/" so they also work on nested routes such as
// /product/:id (a relative "images/x.jpg" would resolve to /product/images/x.jpg).
export const PRODUCT_PLACEHOLDER = "/images/watch.jpg";
export const BLOG_PLACEHOLDER = "/images/blog-1.jpg";

// URL of the image at `index`, else the first image, else the placeholder.
export const getProductImage = (product, index = 0) =>
  product?.images?.[index]?.url || product?.images?.[0]?.url || PRODUCT_PLACEHOLDER;

export const getBlogImage = (blog) => blog?.images?.[0]?.url || BLOG_PLACEHOLDER;
