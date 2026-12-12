const mongoose = require("mongoose");

// Connects to MongoDB and resolves only once the connection is really open.
// (Before, mongoose.connect wasn't awaited: "Database Connected Successfully" was
// printed straight away even if the URL was wrong, and requests failed later.)
const dbConnect = async () => {
  if (!process.env.MONGODB_URL) {
    throw new Error("MONGODB_URL is not set in Backend/.env (see .env.example)");
  }
  await mongoose.connect(process.env.MONGODB_URL);
  console.log("Database Connected Successfully");
};

module.exports = dbConnect;
