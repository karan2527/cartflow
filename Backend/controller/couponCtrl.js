const Coupon = require("../models/couponModel");
const ApiError = require("../utils/ApiError");
const createCrudHandlers = require("../utils/crudFactory");

const validateCoupon = (data, { isCreate }) => {
  if (data.expiry !== undefined) {
    const expiry = new Date(data.expiry);
    if (Number.isNaN(expiry.getTime())) throw new ApiError(400, "Expiry must be a valid date");
    // A new coupon that has already expired is almost certainly a mistake.
    if (isCreate && expiry <= new Date()) {
      throw new ApiError(400, "Expiry must be in the future");
    }
  }
  // Discount range (1-100 %) is enforced by the schema validators.
};

const handlers = createCrudHandlers(Coupon, {
  label: "Coupon",
  createFields: ["name", "expiry", "discount"],
  validate: validateCoupon,
});

module.exports = {
  createCoupon: handlers.create,
  getAllCoupons: handlers.getAll,
  updateCoupon: handlers.update,
  deleteCoupon: handlers.remove,
  getCoupon: handlers.getOne,
};
