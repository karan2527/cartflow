import api from "../../utils/axiosconfig";

const getUsers = async () => {
  const response = await api.get(`user/all-users`);
  return response.data;
};

// The server refuses these for the admin's own account and for the last admin.
const setBlocked = async ({ id, blocked }) => {
  const response = await api.put(`user/${blocked ? "block-user" : "unblock-user"}/${id}`);
  return response.data;
};

const setRole = async ({ id, role }) => {
  const response = await api.put(`user/role/${id}`, { role });
  return response.data;
};

const customerService = {
  getUsers,
  setBlocked,
  setRole,
};

export default customerService;
