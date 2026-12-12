// not Found

const notFound = (req, res, next) => {
  const error = new Error(`Not Found : ${req.originalUrl}`);
  res.status(404);
  next(error);
};

// Error Handler

const errorHandler = (err, req, res, next) => {
  const statuscode =
    err?.statusCode || (res.statusCode == 200 ? 500 : res.statusCode);
  res.status(statuscode);
  res.json({
    status: "fail",
    message: err?.message,
    // Stack traces reveal file paths and internals: only show them in development.
    ...(process.env.NODE_ENV === "development" && { stack: err?.stack }),
  });
};

module.exports = { errorHandler, notFound };
