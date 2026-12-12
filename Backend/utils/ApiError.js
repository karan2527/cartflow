// An error that carries the HTTP status code to send back.
// The central errorHandler reads `statusCode`, so controllers and services can
// write `throw new ApiError(404, "Order not found")` instead of setting res.status first.
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
  }
}

module.exports = ApiError;
