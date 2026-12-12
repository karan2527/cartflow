const User = require("../models/userModel");
const Product = require("../models/productModel");
const Cart = require("../models/cartModel");
const Coupon = require("../models/couponModel");
const Order = require("../models/orderModel");
const uniqid = require("uniqid");

const asyncHandler = require("express-async-handler");
const { generateToken } = require("../config/jwtToken");
const validateMongoDbId = require("../utils/validateMongoDbId");
const {
  generateRefreshToken,
  verifyRefreshToken,
  refreshCookieOptions,
  REFRESH_TOKEN_TTL_MS,
} = require("../config/refreshtoken");
const crypto = require("crypto");
const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");

const validatePasswordStrength = (password) => {
  if (typeof password !== "string" || password.length < User.MIN_PASSWORD_LENGTH) {
    throw new ApiError(
      400,
      `Password must be at least ${User.MIN_PASSWORD_LENGTH} characters long`
    );
  }
};

// Only these user fields are sent along with orders.
const ORDER_USER_FIELDS = "firstname lastname email mobile";
const jwt = require("jsonwebtoken");
const sendEmail = require("./emailCtrl");
const { updateOrderStatus } = require("../services/orderService");
const { createPasswordResetToken } = require("../models/userModel");

// Create a User ----------------------------------------------

const createUser = asyncHandler(async (req, res) => {
  /**
   * TODO:Get the email from req.body
   */
  const email = req.body.email;
  /**
   * TODO:With the help of email find the user exists or not
   */
  const findUser = await User.findOne({ email: email });

  if (!findUser) {
    /**
     * TODO:if user not found user create a new user
     */
    // Only copy the fields a user is allowed to set at sign-up.
    // Passing req.body straight in would let a client send e.g. role: "admin"
    // or isBlocked: false and have it saved (mass assignment).
    const { firstname, lastname, email: userEmail, mobile, password } = req.body;
    validatePasswordStrength(password);
    const newUser = await User.create({
      firstname,
      lastname,
      email: userEmail,
      mobile,
      password,
    });
    // Never send the password hash or tokens back to the client.
    res.json({
      _id: newUser._id,
      firstname: newUser.firstname,
      lastname: newUser.lastname,
      email: newUser.email,
      mobile: newUser.mobile,
      role: newUser.role,
    });
  } else {
    /**
     * TODO:if user found then thow an error: User already exists
     */
    throw new ApiError(409, "User Already Exists");
  }
});

// Login a user
const loginUserCtrl = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  // check if user exists or not
  const findUser = await User.findOne({ email }).select("+password");
  if (findUser && (await findUser.isPasswordMatched(password))) {
    if (findUser.isBlocked) {
      res.status(403);
      throw new Error("This account has been blocked");
    }
    const refreshToken = await generateRefreshToken(findUser?._id);
    const updateuser = await User.findByIdAndUpdate(
      findUser.id,
      {
        refreshToken: refreshToken,
      },
      { returnDocument: "after" }
    );
    res.cookie("refreshToken", refreshToken, {
      ...refreshCookieOptions,
      maxAge: REFRESH_TOKEN_TTL_MS,
    });
    res.json({
      _id: findUser?._id,
      firstname: findUser?.firstname,
      lastname: findUser?.lastname,
      email: findUser?.email,
      mobile: findUser?.mobile,
      token: generateToken(findUser?._id),
    });
  } else {
    res.status(401);
    throw new Error("Invalid Credentials");
  }
});

// admin login

const loginAdmin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  // check if user exists or not
  const findAdmin = await User.findOne({ email }).select("+password");
  // Check the password before the role: the reply for "not an admin" must not
  // reveal whether the email exists. findAdmin can be null for unknown emails.
  if (findAdmin && (await findAdmin.isPasswordMatched(password))) {
    if (findAdmin.role !== "admin") {
      res.status(403);
      throw new Error("Not Authorised");
    }
    if (findAdmin.isBlocked) {
      res.status(403);
      throw new Error("This account has been blocked");
    }
    const refreshToken = await generateRefreshToken(findAdmin?._id);
    const updateuser = await User.findByIdAndUpdate(
      findAdmin.id,
      {
        refreshToken: refreshToken,
      },
      { returnDocument: "after" }
    );
    res.cookie("refreshToken", refreshToken, {
      ...refreshCookieOptions,
      maxAge: REFRESH_TOKEN_TTL_MS,
    });
    res.json({
      _id: findAdmin?._id,
      firstname: findAdmin?.firstname,
      lastname: findAdmin?.lastname,
      email: findAdmin?.email,
      mobile: findAdmin?.mobile,
      role: findAdmin.role, // lets the admin app guard its routes (UX only)
      token: generateToken(findAdmin?._id),
    });
  } else {
    res.status(401);
    throw new Error("Invalid Credentials");
  }
});

// handle refresh token

const handleRefreshToken = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;
  if (!refreshToken) throw new ApiError(401, "No refresh token");

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (error) {
    throw new ApiError(401, "Refresh token is invalid or expired, please log in again");
  }

  // The token must also be the one currently stored for this user. After
  // rotation (below), logout or a password change, older tokens stop working.
  const user = await User.findOne({ _id: decoded.id, refreshToken });
  if (!user) throw new ApiError(401, "Refresh token is no longer valid, please log in again");
  if (user.isBlocked) throw new ApiError(403, "This account has been blocked");

  // Rotation: every refresh issues a new refresh token and invalidates the old one,
  // so a stolen refresh token is only useful until the real user refreshes.
  const newRefreshToken = generateRefreshToken(user._id);
  await User.updateOne({ _id: user._id }, { refreshToken: newRefreshToken });
  res.cookie("refreshToken", newRefreshToken, {
    ...refreshCookieOptions,
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
  res.json({ accessToken: generateToken(user._id) });
});

// logout functionality

const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;
  if (refreshToken) {
    // The filter must be an object. Passing the token string itself (as before)
    // didn't match this user, so the refresh token was never cleared.
    await User.updateOne({ refreshToken }, { $unset: { refreshToken: 1 } });
  }
  res.clearCookie("refreshToken", refreshCookieOptions);
  res.sendStatus(204);
});

// Update a user

const updatedUser = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  validateMongoDbId(_id);

  const updatedUser = await User.findByIdAndUpdate(
    _id,
    {
      firstname: req?.body?.firstname,
      lastname: req?.body?.lastname,
      email: req?.body?.email,
      mobile: req?.body?.mobile,
    },
    {
      returnDocument: "after",
    }
  );
  res.json(updatedUser);
});

// save user Address

const saveAddress = asyncHandler(async (req, res, next) => {
  const { _id } = req.user;
  validateMongoDbId(_id);

  const updatedUser = await User.findByIdAndUpdate(
    _id,
    {
      address: req?.body?.address,
    },
    {
      returnDocument: "after",
    }
  );
  res.json(updatedUser);
});

// Get all users

const getallUser = asyncHandler(async (req, res) => {
  // Sensitive fields are excluded by the schema; wishlist only needs basics here.
  const getUsers = await User.find().populate("wishlist", "title price");
  res.json(getUsers);
});

// Get a single user

const getaUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);

  const getaUser = await User.findById(id);
  if (!getaUser) throw new ApiError(404, "User not found");
  res.json({
    getaUser,
  });
});

// Get a single user

// Admin actions on accounts. Guards, checked on the server:
// - an admin can't block, delete or demote THEMSELVES (they'd lock themselves out)
// - the last active admin can't be removed, blocked or demoted (nobody could
//   manage the store any more)
const ROLES = ["user", "admin"];

const loadTargetUser = async (req) => {
  const { id } = req.params;
  validateMongoDbId(id);
  if (id === req.user._id.toString()) {
    throw new ApiError(400, "You can't do this to your own account");
  }
  const target = await User.findById(id);
  if (!target) throw new ApiError(404, "User not found");
  return target;
};

const ensureAnotherAdminRemains = async (target) => {
  if (target.role !== "admin") return;
  const otherAdmins = await User.countDocuments({
    _id: { $ne: target._id },
    role: "admin",
    isBlocked: { $ne: true },
  });
  if (otherAdmins === 0) throw new ApiError(409, "The store needs at least one active admin");
};

const deleteaUser = asyncHandler(async (req, res) => {
  const target = await loadTargetUser(req);
  await ensureAnotherAdminRemains(target);
  await User.deleteOne({ _id: target._id });
  res.json({ deleteaUser: target });
});

const blockUser = asyncHandler(async (req, res) => {
  const target = await loadTargetUser(req);
  await ensureAnotherAdminRemains(target);
  // Also drop the stored refresh token, so the blocked user is logged out now
  // instead of when their access token expires. (authMiddleware rejects
  // blocked users on every request as well.)
  const blockusr = await User.findByIdAndUpdate(
    target._id,
    { $set: { isBlocked: true }, $unset: { refreshToken: 1 } },
    { returnDocument: "after" }
  );
  res.json(blockusr);
});

// PUT /api/user/role/:id   Body: { role: "user" | "admin" }
const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body || {};
  if (!ROLES.includes(role)) throw new ApiError(400, `Role must be one of: ${ROLES.join(", ")}`);
  const target = await loadTargetUser(req);
  if (target.role === "admin" && role !== "admin") await ensureAnotherAdminRemains(target);
  const updated = await User.findByIdAndUpdate(
    target._id,
    { $set: { role } },
    { returnDocument: "after", runValidators: true }
  );
  res.json(updated);
});

const unblockUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);

  const unblock = await User.findByIdAndUpdate(
    id,
    {
      isBlocked: false,
    },
    {
      returnDocument: "after",
    }
  );
  if (!unblock) throw new ApiError(404, "User not found");
  res.json({
    message: "User UnBlocked",
  });
});

const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, "Current password and new password are required");
  }
  const user = await User.findById(req.user._id).select("+password");
  // Asking for the current password means a stolen or forgotten-open session
  // can't be used to lock the real owner out of the account.
  if (!(await user.isPasswordMatched(currentPassword))) {
    throw new ApiError(401, "Current password is incorrect");
  }
  validatePasswordStrength(newPassword);
  user.password = newPassword;
  // Log out other devices: their refresh token stops working, and access tokens
  // issued before now are rejected (passwordChangedAt is set on save).
  user.refreshToken = undefined;
  await user.save();
  res.json({ message: "Password updated. Please log in again." });
});

// Same reply whether or not the email is registered, so this endpoint
// can't be used to find out which emails have accounts (user enumeration).
const RESET_REQUEST_MESSAGE =
  "If an account exists for this email, a password reset link has been sent.";

const forgotPasswordToken = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  if (!user) {
    return res.json({ message: RESET_REQUEST_MESSAGE });
  }

  // The raw token goes only into the email. The DB stores its hash, and the
  // token is never logged or returned in the response: anyone holding it can
  // set a new password for this account.
  const token = await user.createPasswordResetToken();
  await user.save();

  const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";
  const resetURL = `Hi, Please follow this link to reset your password. This link is valid for 10 minutes from now. <a href='${clientUrl}/reset-password/${token}'>Click Here</a>`;

  try {
    await sendEmail({
      to: user.email,
      text: "Hey User",
      subject: "Forgot Password Link",
      htm: resetURL,
    });
  } catch (error) {
    // Don't leave a usable token behind for an email that never arrived.
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    console.error("Password reset email failed:", error.message);
    res.status(500);
    throw new Error("Could not send the reset email. Please try again later.");
  }

  res.json({ message: RESET_REQUEST_MESSAGE });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const { token } = req.params;
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });
  if (!user) throw new Error(" Token Expired, Please try again later");
  validatePasswordStrength(password);
  user.password = password;
  user.refreshToken = undefined;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  // Don't send the user document back: it contains the password hash.
  res.json({ message: "Password has been reset. Please log in." });
});

const getWishlist = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  const findUser = await User.findById(_id).populate("wishlist");
  res.json(findUser);
});

// Checks a requested cart quantity against what is actually in stock.
const parseCartQuantity = (value, product) => {
  const quantity = Number(value);
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new ApiError(400, "Quantity must be a whole number of at least 1");
  }
  if (quantity > product.quantity) {
    throw new ApiError(
      409,
      product.quantity > 0
        ? `Only ${product.quantity} of "${product.title}" left in stock`
        : `"${product.title}" is out of stock`
    );
  }
  return quantity;
};

const userCart = asyncHandler(async (req, res) => {
  // Any `price` in the body is ignored on purpose: the price comes from the database.
  const { productId, color, quantity } = req.body;
  const { _id } = req.user;

  if (!mongoose.isValidObjectId(productId)) {
    throw new ApiError(400, "Invalid product id");
  }
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  // If the product has colour options, the chosen colour must be one of them.
  if (product.color.length > 0) {
    if (!mongoose.isValidObjectId(color) || !product.color.some((c) => c.equals(color))) {
      throw new ApiError(400, "Please choose a valid colour for this product");
    }
  }

  const validQuantity = parseCartQuantity(quantity, product);

  const newCart = await new Cart({
    userId: _id,
    productId: product._id,
    color: product.color.length > 0 ? color : undefined,
    price: product.price,
    quantity: validQuantity,
  }).save();
  res.json(newCart);
});

const getUserCart = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  validateMongoDbId(_id);
  const cart = await Cart.find({ userId: _id })
    .populate("productId")
    .populate("color");
  res.json(cart);
});

const removeProductFromCart = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  const { cartItemId } = req.params;
  validateMongoDbId(_id);
  const deleteProductFromcart = await Cart.deleteOne({
    userId: _id,
    _id: cartItemId,
  });

  res.json(deleteProductFromcart);
});

const emptyCart = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  validateMongoDbId(_id);
  const deleteCart = await Cart.deleteMany({
    userId: _id,
  });

  res.json(deleteCart);
});

const updateProductQuantityFromCart = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  const { cartItemId, newQuantity } = req.params;
  if (!mongoose.isValidObjectId(cartItemId)) {
    throw new ApiError(400, "Invalid cart item id");
  }

  // Scoped to the logged-in user, so nobody can edit someone else's cart.
  const cartItem = await Cart.findOne({ userId: _id, _id: cartItemId });
  if (!cartItem) {
    throw new ApiError(404, "Cart item not found");
  }
  const product = await Product.findById(cartItem.productId);
  if (!product) {
    throw new ApiError(409, "This product is no longer available");
  }

  cartItem.quantity = parseCartQuantity(newQuantity, product);
  // Keep the stored price current; checkout uses the product price anyway.
  cartItem.price = product.price;
  // Awaited, so the response is only sent once the change is really saved.
  await cartItem.save();
  res.json(cartItem);
});

// Orders are created by the checkout endpoint (services/orderService.js),
// which prices the cart on the server. The old create-order endpoint trusted
// items and totals sent by the browser, so it has been removed.

const getMyOrders = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  const orders = await Order.find({ user: _id })
    .sort({ createdAt: -1 }) // newest first
    .populate("user", ORDER_USER_FIELDS)
    .populate("orderItems.product")
    .populate("orderItems.color");
  res.json({
    orders,
  });
});

const getAllOrders = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  const orders = await Order.find().populate("user", ORDER_USER_FIELDS);
  // .populate("orderItems.product")
  // .populate("orderItems.color");
  res.json({
    orders,
  });
});

const getsingleOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const orders = await Order.findOne({ _id: id })
    .populate("user", ORDER_USER_FIELDS)
    .populate("orderItems.product")
    .populate("orderItems.color");
  if (!orders) throw new ApiError(404, "Order not found");
  res.json({
    orders,
  });
});

// The rules (which statuses, cancel = restock) live in the order service.
const updateOrder = asyncHandler(async (req, res) => {
  const orders = await updateOrderStatus(req.params.id, req.body?.status);
  res.json({ orders });
});

// Revenue reports count only paid orders (not pending, failed or expired ones).
// Orders saved before paymentStatus existed have no value and were only created
// after payment, so they count too.
// Orders waiting for a refund, and cancelled ones, are excluded.
const paidOrdersSince = (startDate) => ({
  $match: {
    createdAt: { $gte: startDate, $lte: new Date() },
    // $in with null also matches old orders that have no paymentStatus field.
    paymentStatus: { $in: ["paid", null] },
    orderStatus: { $nin: ["Refund Pending", "Cancelled"] },
  },
});

// First day of the month, 11 months ago: a 12-month window including this month.
const startOfReportWindow = () => {
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  start.setMonth(start.getMonth() - 11);
  return start;
};

const getMonthWiseOrderIncome = asyncHandler(async (req, res) => {
  const data = await Order.aggregate([
    paidOrdersSince(startOfReportWindow()),
    {
      $group: {
        // 0-based month (0 = January) from the order's real creation date.
        // The dashboard looks up monthNames[_id.month].
        _id: {
          month: { $subtract: [{ $month: "$createdAt" }, 1] },
        },
        amount: { $sum: "$totalPriceAfterDiscount" },
        count: { $sum: 1 },
      },
    },
  ]);
  res.json(data);
});

const getYearlyTotalOrder = asyncHandler(async (req, res) => {
  const data = await Order.aggregate([
    paidOrdersSince(startOfReportWindow()),
    {
      $group: {
        _id: null,
        amount: { $sum: "$totalPriceAfterDiscount" },
        count: { $sum: 1 },
      },
    },
  ]);
  res.json(data);
});

module.exports = {
  createUser,
  loginUserCtrl,
  getallUser,
  getaUser,
  deleteaUser,
  updatedUser,
  blockUser,
  unblockUser,
  updateUserRole,
  handleRefreshToken,
  logout,
  updatePassword,
  forgotPasswordToken,
  resetPassword,
  loginAdmin,
  getWishlist,
  saveAddress,
  userCart,
  getUserCart,
  getMyOrders,
  emptyCart,
  getMonthWiseOrderIncome,
  getAllOrders,
  getsingleOrder,
  updateOrder,
  getYearlyTotalOrder,

  removeProductFromCart,
  updateProductQuantityFromCart,
};
