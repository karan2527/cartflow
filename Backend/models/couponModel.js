const mongoose = require("mongoose"); // Erase if already required

// Declare the Schema of the Mongo model
var couponSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
  },
  expiry: {
    type: Date,
    required: true,
  },
  // Percentage off.
  discount: {
    type: Number,
    required: true,
    min: [1, "Discount must be between 1 and 100"],
    max: [100, "Discount must be between 1 and 100"],
  },
});

//Export the model
module.exports = mongoose.model("Coupon", couponSchema);
