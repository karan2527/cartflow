import api from "../../utils/axiosConfig";
// Builds the query string with URLSearchParams so values are URL-encoded
// (a brand like "B&O" would otherwise split the query) and empty filters are
// left out.
const getProducts = async (data) => {
  const params = new URLSearchParams();
  if (data?.brand) params.append("brand", data.brand);
  if (data?.tag) params.append("tags", data.tag);
  if (data?.category) params.append("category", data.category);
  if (data?.minPrice) params.append("price[gte]", data.minPrice);
  if (data?.maxPrice) params.append("price[lte]", data.maxPrice);
  if (data?.sort) params.append("sort", data.sort);
  if (data?.q) params.append("q", data.q);
  // With page the API answers { products, total, page, pages, limit }.
  if (data?.page) params.append("page", data.page);
  if (data?.limit) params.append("limit", data.limit);
  const response = await api.get(`product?${params.toString()}`);
  return response.data;
};

const getSingleProduct = async (id) => {
  const response = await api.get(`product/${id}`);
  if (response.data) {
    return response.data;
  }
};

const addToWishlist = async (prodId) => {
  const response = await api.put(
    `product/wishlist`,
    { prodId });
  if (response.data) {
    return response.data;
  }
};

const rateProduct = async (data) => {
  const response = await api.put(`product/rating`, data);
  if (response.data) {
    return response.data;
  }
};

export const productSevice = {
  getProducts,
  addToWishlist,
  getSingleProduct,
  rateProduct,
};
