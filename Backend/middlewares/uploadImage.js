const multer = require("multer");
const sharp = require("sharp");
const ApiError = require("../utils/ApiError");

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_FORMATS = ["jpeg", "png", "webp"]; // as detected by sharp from the bytes
const MAX_FILE_SIZE = 1000000; // 1 MB
const MAX_DIMENSION = 1200; // px, longest side after resizing

// Files are kept in memory, not written to public/images. Local disk breaks on
// hosts with several instances or a read-only/ephemeral filesystem, and the old
// code had to clean up temp files by hand.
const uploadPhoto = multer({
  storage: multer.memoryStorage(),
  // First, cheap check on the type the browser claims. It can be faked, so the
  // real check is done on the file contents in processImages below.
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) return cb(null, true);
    cb(new ApiError(400, "Only JPEG, PNG or WebP images are allowed"));
  },
  limits: { fileSize: MAX_FILE_SIZE, files: 10 },
});

// Checks each file really is an image by decoding it (magic bytes + structure),
// then resizes it and re-encodes it as JPEG. Re-encoding also drops anything
// hidden in the file (scripts, metadata such as GPS location).
// (Before, the resize wrote a new file and then deleted it, so it did nothing,
// and a .jpg that was really HTML or a script was accepted because only the
// client-supplied Content-Type was checked.)
const processImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      throw new ApiError(400, "Please attach at least one image");
    }
    for (const file of req.files) {
      let metadata;
      try {
        metadata = await sharp(file.buffer).metadata();
      } catch (error) {
        throw new ApiError(400, `"${file.originalname}" is not a valid image`);
      }
      if (!ALLOWED_FORMATS.includes(metadata.format)) {
        throw new ApiError(400, `"${file.originalname}" is not a JPEG, PNG or WebP image`);
      }
      file.buffer = await sharp(file.buffer)
        .rotate() // respect the camera's orientation before metadata is stripped
        .resize(MAX_DIMENSION, MAX_DIMENSION, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 85 })
        .toBuffer();
      file.mimetype = "image/jpeg";
    }
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadPhoto, processImages };
