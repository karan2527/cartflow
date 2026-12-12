const bodyParser = require("body-parser");
const express = require("express");
const dbConnect = require("./config/dbConnect");
const { notFound, errorHandler } = require("./middlewares/errorHandler");
const app = express();
const dotenv = require("dotenv").config();
const PORT = process.env.PORT || 5000;
const authRouter = require("./routes/authRoute");
const productRouter = require("./routes/productRoute");
const blogRouter = require("./routes/blogRoute");
const categoryRouter = require("./routes/prodcategoryRoute");
const blogcategoryRouter = require("./routes/blogCatRoute");
const brandRouter = require("./routes/brandRoute");
const colorRouter = require("./routes/colorRoute");
const enqRouter = require("./routes/enqRoute");
const couponRouter = require("./routes/couponRoute");
const uploadRouter = require("./routes/uploadRoute");
const paymentWebhookRouter = require("./routes/paymentWebhookRoute");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
const cors = require("cors");

app.use(morgan("dev"));
app.use(cors());
// Must come before bodyParser.json(): the webhook needs the raw request body
// to verify Razorpay's signature.
app.use("/api/payment", paymentWebhookRouter);
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(cookieParser());
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is running successfully",
    timestamp: new Date().toISOString(),
  });
});
app.use("/api/user", authRouter);
app.use("/api/product", productRouter);
app.use("/api/blog", blogRouter);
app.use("/api/category", categoryRouter);
app.use("/api/blogcategory", blogcategoryRouter);
app.use("/api/brand", brandRouter);
app.use("/api/coupon", couponRouter);
app.use("/api/color", colorRouter);
app.use("/api/enquiry", enqRouter);
app.use("/api/upload", uploadRouter);

app.use(notFound);
app.use(errorHandler);
// Start accepting requests only once the database is connected, and stop with a
// clear message if it can't connect, instead of running half-broken.
const startServer = async () => {
  try {
    await dbConnect();
  } catch (error) {
    console.error(`Database connection failed: ${error.message}`);
    process.exit(1);
  }
  app.listen(PORT, () => {
    console.log(`Server is running  at PORT ${PORT}`);
  });
};

// A promise rejection nobody handled means the app is in an unknown state:
// log it and exit so the process manager (nodemon, PM2, the host) restarts it cleanly.
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);
  process.exit(1);
});

startServer();
