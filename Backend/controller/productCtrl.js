const Product = require("../models/productModel");
const Order = require("../models/orderModel");
const User = require("../models/userModel");
const asyncHandler = require("express-async-handler");
const slugify = require("slugify");
const validateMongoDbId = require("../utils/validateMongoDbId");
const ApiError = require("../utils/ApiError");
const pickFields = require("../utils/pickFields");
const { sanitizeRichText } = require("../utils/sanitizeHtml");
const { buildProductQuery } = require("../utils/productQuery");

// Fields an admin may set. sold, ratings and totalrating are maintained by the
// server (orders and reviews), so a request can't fake them.
const PRODUCT_FIELDS = [
  "title", "description", "price", "category", "brand", "quantity", "color", "tags", "images",
];

const cleanProductInput = (body) => {
  const data = pickFields(body, PRODUCT_FIELDS);
  if (data.title !== undefined) data.slug = slugify(String(data.title), { lower: true, strict: true });
  if (data.description !== undefined) data.description = sanitizeRichText(data.description);
  if (data.price !== undefined && !(Number(data.price) >= 0)) {
    throw new ApiError(400, "Price must be a number of 0 or more");
  }
  if (data.quantity !== undefined && !(Number.isInteger(Number(data.quantity)) && Number(data.quantity) >= 0)) {
    throw new ApiError(400, "Quantity must be a whole number of 0 or more");
  }
  return data;
};

const createProduct = asyncHandler(async (req, res) => {
  const newProduct = await Product.create(cleanProductInput(req.body));
  res.status(201).json(newProduct);
});

const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const updated = await Product.findByIdAndUpdate(id, cleanProductInput(req.body), {
    returnDocument: "after",
    runValidators: true,
  });
  if (!updated) throw new ApiError(404, "Product not found");
  res.json(updated);
});

const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const deletedProduct = await Product.findByIdAndDelete(id);
  if (!deletedProduct) throw new ApiError(404, "Product not found");
  res.json(deletedProduct);
});

const getaProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const findProduct = await Product.findById(id)
    .populate("color")
    .populate("ratings.postedby", "firstname lastname");
  if (!findProduct) throw new ApiError(404, "Product not found");
  res.json(findProduct);
});

// GET /api/product?brand=&category=&tags=&color=&price[gte]=&price[lte]=&q=&sort=&fields=&page=&limit=
// Without ?page the reply is a plain array (as before), so the home page,
// admin lists etc. keep working. With ?page it is
// { products, total, page, pages, limit } for paginated pages like the store.
const getAllProduct = asyncHandler(async (req, res) => {
  const { filter, sort, fields, limit, skip, page } = buildProductQuery(req.query);
  const findProducts = () => Product.find(filter).sort(sort).select(fields).skip(skip).limit(limit);
  if (req.query.page === undefined) return res.json(await findProducts());

  const [products, total] = await Promise.all([findProducts(), Product.countDocuments(filter)]);
  res.json({ products, total, page, pages: Math.max(1, Math.ceil(total / limit)), limit });
});
const addToWishlist = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  const { prodId } = req.body;
  validateMongoDbId(prodId);
  if (!(await Product.exists({ _id: prodId }))) throw new ApiError(404, "Product not found");
  const alreadyAdded = req.user.wishlist.some((id) => id.toString() === prodId);
  // $addToSet / $pull are single atomic updates (no duplicates from double clicks).
  const user = await User.findByIdAndUpdate(
    _id,
    alreadyAdded ? { $pull: { wishlist: prodId } } : { $addToSet: { wishlist: prodId } },
    { returnDocument: "after" }
  );
  res.json(user);
});

const rating = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  const { star, prodId, comment } = req.body;
  validateMongoDbId(prodId);
  const stars = Number(star);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    throw new ApiError(400, "Rating must be a whole number from 1 to 5");
  }
  if (comment !== undefined && (typeof comment !== "string" || comment.length > 1000)) {
    throw new ApiError(400, "Comment must be text of at most 1000 characters");
  }

  const product = await Product.findById(prodId);
  if (!product) throw new ApiError(404, "Product not found");

  // Verified purchases only: the user must have received this product in a
  // delivered order. Stops fake reviews from accounts that never bought it.
  const hasReceivedIt = await Order.exists({
    user: _id,
    orderStatus: "Delivered",
    "orderItems.product": prodId,
  });
  if (!hasReceivedIt) {
    throw new ApiError(403, "Only customers who have received this product can review it");
  }

  // Update this user's existing rating on THIS product, or add a new one.
  // (Before, the update matched on the rating sub-document alone, without the
  // product id, and crashed with a 500 if the product didn't exist: B11.)
  const updated = await Product.updateOne(
    { _id: prodId, "ratings.postedby": _id },
    { $set: { "ratings.$.star": stars, "ratings.$.comment": comment, "ratings.$.verified": true } }
  );
  if (updated.matchedCount === 0) {
    await Product.updateOne(
      { _id: prodId },
      { $push: { ratings: { star: stars, comment, postedby: _id, verified: true } } }
    );
  }

  const fresh = await Product.findById(prodId);
  const total = fresh.ratings.reduce((sum, r) => sum + r.star, 0);
  fresh.ratingCount = fresh.ratings.length;
  fresh.totalrating = fresh.ratingCount ? Math.round(total / fresh.ratingCount) : 0;
  await fresh.save();
  await fresh.populate("ratings.postedby", "firstname lastname");
  res.json(fresh);
});

module.exports = {
  createProduct,
  getaProduct,
  getAllProduct,
  updateProduct,
  deleteProduct,
  addToWishlist,
  rating,
};
