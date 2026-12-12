// not Found

const notFound = (req, res, next) => {
  const error = new Error(`Not Found : ${req.originalUrl}`);
  res.status(404);
  next(error);
};

// Error Handler

// Maps common database errors to the right HTTP status and a readable message,
// so a bad request isn't reported as a 500 server error.
const mapKnownError = (err) => {
  if (err?.name === "ValidationError") {
    const message = Object.values(err.errors || {})
      .map((e) => e.message)
      .join(", ");
    return { status: 400, message: message || "Invalid data" };
  }
  if (err?.name === "CastError") {
    return { status: 400, message: `Invalid value for ${err.path}` };
  }
  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue || err.keyPattern || {})[0] || "value";
    return { status: 409, message: `A record with this ${field} already exists` };
  }
  if (err?.name === "MulterError") {
    return { status: 400, message: err.message };
  }
  if (err?.type === "entity.too.large") {
    return { status: 413, message: "Request body is too large" };
  }
  if (err?.type === "entity.parse.failed") {
    return { status: 400, message: "Request body is not valid JSON" };
  }
  return null;
};

const errorHandler = (err, req, res, next) => {
  const known = mapKnownError(err);
  const statuscode =
    err?.statusCode ||
    known?.status ||
    (res.statusCode == 200 ? 500 : res.statusCode);
  res.status(statuscode);
  res.json({
    status: "fail",
    message: known?.message || err?.message,
    // Stack traces reveal file paths and internals: only show them in development.
    ...(process.env.NODE_ENV === "development" && { stack: err?.stack }),
  });
};

module.exports = { errorHandler, notFound };
