const { razorpayInstance, razorpayKeyId } = require("../config/razorpay");

const checkout = async (req, res) => {
  const { amount } = req.body;
  const option = {
    amount: amount * 100,
    currency: "INR",
  };
  const order = await razorpayInstance.orders.create(option);
  res.json({
    success: true,
    order,
    keyId: razorpayKeyId,
  });
};

const paymentVerification = async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId } = req.body;
  res.json({
    razorpayOrderId,
    razorpayPaymentId,
  });
};

module.exports = {
  checkout,
  paymentVerification,
};
