const Blog = require("../models/blogModel");
const asyncHandler = require("express-async-handler");
const validateMongoDbId = require("../utils/validateMongoDbId");
const ApiError = require("../utils/ApiError");
const pickFields = require("../utils/pickFields");
const { sanitizeRichText } = require("../utils/sanitizeHtml");
// (Before: `const cloudinaryUploadImg = require("../utils/cloudinary")` imported
// the whole module object, so calling it as a function threw: B14.)
const { uploadBuffers } = require("./uploadCtrl");

// Fields an admin may set. likes, dislikes, numViews etc. are managed by the server.
const BLOG_FIELDS = ["title", "description", "category", "images"];

const cleanBlogInput = (body) => {
  const data = pickFields(body, BLOG_FIELDS);
  if (data.description !== undefined) data.description = sanitizeRichText(data.description);
  return data;
};

const createBlog = asyncHandler(async (req, res) => {
  const newBlog = await Blog.create(cleanBlogInput(req.body));
  res.status(201).json(newBlog);
});

const updateBlog = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const updated = await Blog.findByIdAndUpdate(id, cleanBlogInput(req.body), {
    returnDocument: "after",
    runValidators: true,
  });
  if (!updated) throw new ApiError(404, "Blog not found");
  res.json(updated);
});

const getBlog = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  // One query: increment the view count and return the blog.
  const blog = await Blog.findByIdAndUpdate(id, { $inc: { numViews: 1 } }, { returnDocument: "after" })
    .populate("likes", "firstname lastname")
    .populate("dislikes", "firstname lastname");
  if (!blog) throw new ApiError(404, "Blog not found");
  res.json(blog);
});

const getAllBlogs = asyncHandler(async (req, res) => {
  res.json(await Blog.find());
});

const deleteBlog = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const deletedBlog = await Blog.findByIdAndDelete(id);
  if (!deletedBlog) throw new ApiError(404, "Blog not found");
  res.json(deletedBlog);
});

const liketheBlog = asyncHandler(async (req, res) => {
  const { blogId } = req.body;
  validateMongoDbId(blogId);
  // Find the blog which you want to be liked
  const blog = await Blog.findById(blogId);
  if (!blog) throw new ApiError(404, "Blog not found");
  // find the login user
  const loginUserId = req?.user?._id;
  // find if the user has liked the blog
  const isLiked = blog?.isLiked;
  // find if the user has disliked the blog
  const alreadyDisliked = blog?.dislikes?.find(
    (userId) => userId?.toString() === loginUserId?.toString()
  );
  if (alreadyDisliked) {
    const blog = await Blog.findByIdAndUpdate(
      blogId,
      {
        $pull: { dislikes: loginUserId },
        isDisliked: false,
      },
      { returnDocument: "after" }
    );
    res.json(blog);
  }
  if (isLiked) {
    const blog = await Blog.findByIdAndUpdate(
      blogId,
      {
        $pull: { likes: loginUserId },
        isLiked: false,
      },
      { returnDocument: "after" }
    );
    res.json(blog);
  } else {
    const blog = await Blog.findByIdAndUpdate(
      blogId,
      {
        $push: { likes: loginUserId },
        isLiked: true,
      },
      { returnDocument: "after" }
    );
    res.json(blog);
  }
});
const disliketheBlog = asyncHandler(async (req, res) => {
  const { blogId } = req.body;
  validateMongoDbId(blogId);
  // Find the blog which you want to be liked
  const blog = await Blog.findById(blogId);
  if (!blog) throw new ApiError(404, "Blog not found");
  // find the login user
  const loginUserId = req?.user?._id;
  // find if the user has liked the blog
  const isDisLiked = blog?.isDisliked;
  // find if the user has disliked the blog
  const alreadyLiked = blog?.likes?.find(
    (userId) => userId?.toString() === loginUserId?.toString()
  );
  if (alreadyLiked) {
    const blog = await Blog.findByIdAndUpdate(
      blogId,
      {
        $pull: { likes: loginUserId },
        isLiked: false,
      },
      { returnDocument: "after" }
    );
    res.json(blog);
  }
  if (isDisLiked) {
    const blog = await Blog.findByIdAndUpdate(
      blogId,
      {
        $pull: { dislikes: loginUserId },
        isDisliked: false,
      },
      { returnDocument: "after" }
    );
    res.json(blog);
  } else {
    const blog = await Blog.findByIdAndUpdate(
      blogId,
      {
        $push: { dislikes: loginUserId },
        isDisliked: true,
      },
      { returnDocument: "after" }
    );
    res.json(blog);
  }
});

const uploadImages = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  if (!(await Blog.exists({ _id: id }))) throw new ApiError(404, "Blog not found");
  const images = await uploadBuffers(req.files);
  const blog = await Blog.findByIdAndUpdate(id, { images }, { returnDocument: "after" });
  res.json(blog);
});

module.exports = {
  createBlog,
  updateBlog,
  getBlog,
  getAllBlogs,
  deleteBlog,
  liketheBlog,
  disliketheBlog,
  uploadImages,
};
