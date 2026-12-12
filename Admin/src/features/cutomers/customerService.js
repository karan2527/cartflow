import api from "../../utils/axiosconfig";
const getUsers = async () => {
  const response = await api.get(`user/all-users`);

  return response.data;
};

const customerService = {
  getUsers,
};

export default customerService;
