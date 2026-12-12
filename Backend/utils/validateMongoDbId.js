const mongoose = require("mongoose");
const ApiError = require("./ApiError");

// A malformed id is the client's mistake: 400, not a 500 server error.
const validateMongoDbId = (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "This id is not valid");
  }
};
module.exports = validateMongoDbId;
