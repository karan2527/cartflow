import api from "../../utils/axiosConfig";
const getBlogs = async () => {
  const response = await api.get(`blog`);
  if (response.data) {
    return response.data;
  }
};

const getBlog = async (id) => {
  const response = await api.get(`blog/${id}`);
  if (response.data) {
    return response.data;
  }
};

export const blogService = {
  getBlogs,
  getBlog,
};
