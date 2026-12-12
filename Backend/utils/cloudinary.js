const { v2: cloudinary } = require("cloudinary");

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.API_KEY,
  api_secret: process.env.SECRET_KEY,
});

// Uploads an image held in memory. Rejects on failure. (Before, the helper
// resolved even when Cloudinary returned an error, so a failed upload looked
// successful and saved an image with an undefined URL.)
const cloudinaryUploadImg = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: "image" },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          asset_id: result.asset_id,
          public_id: result.public_id,
        });
      }
    );
    stream.end(buffer);
  });

// Deletes an image by its public id. Rejects on failure.
const cloudinaryDeleteImg = async (publicId) => {
  const result = await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  return result?.result; // "ok" or "not found"
};

module.exports = { cloudinaryUploadImg, cloudinaryDeleteImg, cloudinary };
