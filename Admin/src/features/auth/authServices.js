import api from "../../utils/axiosconfig";
const login = async (user) => {
  const response = await api.post(`user/admin-login`, user);
  if (response.data) {
    localStorage.setItem("user", JSON.stringify(response.data));
  }
  return response.data;
};
const getOrders = async () => {
  const response = await api.get(`user/getallorders`);

  return response.data;
};
const getOrder = async (id) => {
  const response = await api.get(
    `user/getaOrder/${id}`);

  return response.data;
};

const updateOrder = async (data) => {
  const response = await api.put(
    `user/updateOrder/${data.id}`,
    { status: data.status });

  return response.data;
};

// The refund itself is made by a person in the Razorpay dashboard; this only
// records that it was done.
const markOrderRefunded = async (id) => {
  const response = await api.put(`user/order/${id}/refunded`);
  return response.data;
};

const getMonthlyOrders = async () => {
  const response = await api.get(
    `user/getMonthWiseOrderIncome`);

  return response.data;
};

const getYearlyStats = async () => {
  const response = await api.get(
    `user/getyearlyorders`);

  return response.data;
};

const authService = {
  login,
  getOrders,
  getOrder,
  getMonthlyOrders,
  getYearlyStats,
  updateOrder,
  markOrderRefunded,
};

export default authService;
