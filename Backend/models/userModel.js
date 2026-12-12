const mongoose = require("mongoose"); // Erase if already required
const bcrypt = require("bcrypt");
const crypto = require("crypto");
// Declare the Schema of the Mongo model
var userSchema = new mongoose.Schema(
  {
    firstname: {
      type: String,
      required: true,
    },
    lastname: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    mobile: {
      type: String,
      required: true,
      unique: true,
    },
    // select: false = never loaded unless a query asks for it with
    // .select("+password"), so it can't leak into API responses by accident.
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    cart: {
      type: Array,
      default: [],
    },
    address: {
      type: String,
    },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    refreshToken: {
      type: String,
      select: false,
    },
    passwordChangedAt: Date,
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
  },
  {
    timestamps: true,
    // Second line of defence: even if a query does load these fields,
    // they are stripped whenever a user is turned into JSON for a response.
    toJSON: {
      transform: (doc, ret) => {
        delete ret.password;
        delete ret.refreshToken;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        return ret;
      },
    },
  }
);

const MIN_PASSWORD_LENGTH = 8;

userSchema.pre("save", async function () {
  // Only hash when the password itself changed. (Before, `next()` was called
  // without `return`, so the hook fell through and re-hashed the already-hashed
  // password on every save.) Mongoose 9 uses async hooks with no `next`.
  if (!this.isModified("password")) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  // Record when the password changed (not on sign-up), so tokens issued before
  // this moment can be rejected. 1 s earlier so a token issued right after the
  // change (same second) still counts as newer.
  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
});
userSchema.methods.isPasswordMatched = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};
userSchema.methods.createPasswordResetToken = async function () {
  const resettoken = crypto.randomBytes(32).toString("hex");
  this.passwordResetToken = crypto
    .createHash("sha256")
    .update(resettoken)
    .digest("hex");
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  return resettoken;
};

// True if the token was issued before the last password change.
userSchema.methods.changedPasswordAfter = function (tokenIssuedAtSeconds) {
  if (!this.passwordChangedAt) return false;
  return tokenIssuedAtSeconds * 1000 < this.passwordChangedAt.getTime();
};

//Export the model
const User = mongoose.model("User", userSchema);
User.MIN_PASSWORD_LENGTH = MIN_PASSWORD_LENGTH;
module.exports = User;
