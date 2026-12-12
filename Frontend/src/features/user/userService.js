import api from "../../utils/axiosConfig";
const register = async (userData) => {
  const response = await api.post(`user/register`, userData);
  if (response.data) {
    return response.data;
  }
};

const login = async (userData) => {
  const response = await api.post(`user/login`, userData);

  if (response.data) {
    localStorage.setItem("customer", JSON.stringify(response.data));
  }
  return response.data;
};

const getUserWislist = async () => {
  const response = await api.get(`user/wishlist`);
  if (response.data) {
    return response.data;
  }
};

const addToCart = async (cartData) => {
  const response = await api.post(`user/cart`, cartData);
  if (response.data) {
    return response.data;
  }
};

const getCart = async () => {
  const response = await api.get(`user/cart`);
  if (response.data) {
    return response.data;
  }
};

const removeProductFromCart = async (data) => {
  const response = await api.delete(
    `user/delete-product-cart/${data.id}`);
  if (response.data) {
    return response.data;
  }
};

const updateProductFromCart = async (cartDetail) => {
  const response = await api.delete(
    `user/update-product-cart/${cartDetail.cartItemId}/${cartDetail.quantity}`);
  if (response.data) {
    return response.data;
  }
};

const getUserOrders = async () => {
  const response = await api.get(`user/getmyorders`);

  if (response.data) {
    return response.data;
  }
};

const updateUser = async (data) => {
  const response = await api.put(
    `user/edit-user`,
    data.data);

  if (response.data) {
    return response.data;
  }
};

const forgotPasswordToken = async (data) => {
  const response = await api.post(
    `user/forgot-password-token`,
    data
  );

  if (response.data) {
    return response.data;
  }
};

const resetPass = async (data) => {
  const response = await api.put(
    `user/reset-password/${data.token}`,
    {
      password: data?.password,
    }
  );

  if (response.data) {
    return response.data;
  }
};

const emptyCart = async () => {
  const response = await api.delete(`user/empty-cart`);

  if (response.data) {
    return response.data;
  }
};

export const authService = {
  register,
  login,
  getUserWislist,
  addToCart,
  getCart,
  removeProductFromCart,
  updateProductFromCart,
  getUserOrders,
  updateUser,
  forgotPasswordToken,
  resetPass,
  emptyCart,
};
