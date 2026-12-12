const mongoose = require("mongoose"); // Erase if already required

// Declare the Schema of the Mongo model
var orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    shippingInfo: {
      firstname: {
        type: String,
        required: true,
      },
      lastname: {
        type: String,
        required: true,
      },
      address: {
        type: String,
        required: true,
      },
      city: {
        type: String,
        required: true,
      },
      state: {
        type: String,
        required: true,
      },
      other: {
        type: String,
      },
      pincode: {
        type: Number,
        required: true,
      },
      // Not required at schema level so older orders (saved before this field
      // existed) still validate when an admin updates them. New orders always set it.
      country: {
        type: String,
      },
    },
    paymentInfo: {
      razorpayOrderId: {
        type: String,
        required: true,
      },
      // Set only after the payment signature has been verified.
      razorpayPaymentId: {
        type: String,
      },
    },
    // "pending" until the payment is verified, then "paid".
    // "failed": Razorpay reported a failed attempt (the customer may still retry).
    // "expired": left unpaid for too long; the order shows as "Cancelled".
    // Orders created before this field existed were only saved after payment,
    // so they have no value here and are treated as paid by the reports.
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "expired"],
    },
    shippingFee: {
      type: Number,
      default: 0,
    },
    orderItems: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        // Optional: products without colour options have none.
        color: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Color",
        },
        quantity: {
          type: Number,
          required: true,
        },
        price: {
          type: Number,
          required: true,
        },
      },
    ],
    // Set when the payment is verified. (Before, the default was `Date.now()`,
    // which is evaluated once when the server starts, so every order got the same date.)
    // The old `month` field had the same bug; reports now use createdAt instead.
    paidAt: {
      type: Date,
    },
    totalPrice: {
      type: Number,
      required: true,
    },
    totalPriceAfterDiscount: {
      type: Number,
      required: true,
    },
    orderStatus: {
      type: String,
      default: "Ordered",
    },
  },
  {
    timestamps: true,
  }
);

//Export the model
module.exports = mongoose.model("Order", orderSchema);
