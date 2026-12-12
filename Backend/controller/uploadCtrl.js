const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const { cloudinaryUploadImg, cloudinaryDeleteImg } = require("../utils/cloudinary");

// Uploads the already-validated, resized images (see middlewares/uploadImage.js).
// Shared by product image upload and blog image upload.
const uploadBuffers = async (files) => {
  try {
    return await Promise.all(files.map((file) => cloudinaryUploadImg(file.buffer)));
  } catch (error) {
    console.error("Image upload failed:", error?.message);
    throw new ApiError(502, "Image upload failed, please try again");
  }
};

// POST /api/upload  -> [{ url, asset_id, public_id }]
const uploadImages = asyncHandler(async (req, res) => {
  res.json(await uploadBuffers(req.files));
});

// DELETE /api/upload/delete-img/:id
const deleteImages = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!/^[\w-]{1,200}$/.test(id)) throw new ApiError(400, "Invalid image id");
  let result;
  try {
    // Awaited now: before, the response said "Deleted" before (and even if) it happened.
    result = await cloudinaryDeleteImg(id);
  } catch (error) {
    console.error("Image delete failed:", error?.message);
    throw new ApiError(502, "Image delete failed, please try again");
  }
  if (result === "not found") throw new ApiError(404, "Image not found");
  res.json({ message: "Deleted" });
});

module.exports = { uploadImages, deleteImages, uploadBuffers };
