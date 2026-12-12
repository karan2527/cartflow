import api from "../../utils/axiosconfig";
const getProductCategories = async () => {
  const response = await api.get(`category/`);

  return response.data;
};
const createCategory = async (category) => {
  const response = await api.post(`category/`, category);

  return response.data;
};

const getProductCategory = async (id) => {
  const response = await api.get(`category/${id}`);

  return response.data;
};

const deleteProductCategory = async (id) => {
  const response = await api.delete(`category/${id}`);

  return response.data;
};
const updateProductCategory = async (category) => {
  const response = await api.put(
    `category/${category.id}`,
    { title: category.pCatData.title });

  return response.data;
};
const pCategoryService = {
  getProductCategories,
  createCategory,
  getProductCategory,
  deleteProductCategory,
  updateProductCategory,
};

export default pCategoryService;
