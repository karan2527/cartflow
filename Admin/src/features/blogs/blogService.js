import api from "../../utils/axiosconfig";
const getBlogs = async () => {
  const response = await api.get(`blog/`);

  return response.data;
};
const createBlog = async (blog) => {
  const response = await api.post(`blog/`, blog);

  return response.data;
};
const updateBlog = async (blog) => {
  const response = await api.put(
    `blog/${blog.id}`,
    {
      title: blog.blogData.title,
      description: blog.blogData.description,
      category: blog.blogData.category,
      images: blog.blogData.images,
    });

  return response.data;
};
const getBlog = async (id) => {
  const response = await api.get(`blog/${id}`);

  return response.data;
};

const deleteBlog = async (id) => {
  const response = await api.delete(`blog/${id}`);

  return response.data;
};
const blogService = {
  getBlogs,
  createBlog,
  getBlog,
  updateBlog,
  deleteBlog,
};

export default blogService;
