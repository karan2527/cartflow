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
const {
  corsMiddleware,
  helmetMiddleware,
  apiLimiter,
  authLimiter,
} = require("./middlewares/security");
const { rejectMongoOperators } = require("./middlewares/rejectMongoOperators");

// Behind a reverse proxy / load balancer (Render, Railway, Nginx...), set
// TRUST_PROXY=1 so rate limiting sees the real client IP, not the proxy's.
if (process.env.TRUST_PROXY) {
  app.set("trust proxy", Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
}

app.use(helmetMiddleware);
app.use(morgan("dev"));
app.use(corsMiddleware);
app.use("/api", apiLimiter);
// Strict limits on endpoints attackers hammer to guess passwords or spam emails.
["/api/user/login", "/api/user/admin-login", "/api/user/register", "/api/user/forgot-password-token", "/api/user/reset-password"].forEach(
  (path) => app.use(path, authLimiter)
);
// Must come before express.json(): the webhook needs the raw request body
// to verify Razorpay's signature.
app.use("/api/payment", paymentWebhookRouter);
// Size limits stop huge bodies from tying up the server.
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));
app.use(cookieParser());
app.use(rejectMongoOperators);
// Opening the API's address in a browser shows this instead of a 404 page.
app.get("/", (req, res) => {
  res.json({ name: "CartFlow API", health: "/health", api: "/api" });
});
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
