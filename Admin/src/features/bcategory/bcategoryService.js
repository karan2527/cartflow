import api from "../../utils/axiosconfig";
const getBlogCategories = async () => {
  const response = await api.get(`blogcategory/`);

  return response.data;
};
const createBlogCategory = async (bcat) => {
  const response = await api.post(`blogcategory/`, bcat);

  return response.data;
};
const updateBlogCategory = async (blogCat) => {
  const response = await api.put(
    `blogcategory/${blogCat.id}`,
    { title: blogCat.blogCatData.title });

  return response.data;
};
const getBlogCategory = async (id) => {
  const response = await api.get(`blogcategory/${id}`);

  return response.data;
};

const deleteBlogCategory = async (id) => {
  const response = await api.delete(`blogcategory/${id}`);

  return response.data;
};
const bCategoryService = {
  getBlogCategories,
  createBlogCategory,
  deleteBlogCategory,
  getBlogCategory,
  deleteBlogCategory,
  updateBlogCategory,
};

export default bCategoryService;
