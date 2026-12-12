// Rejects requests whose body, query or params contain keys starting with "$".
//
// express.json() turns {"email": {"$ne": null}} into a real object. If that
// reaches a query like User.findOne({ email }), MongoDB treats "$ne" as an
// operator ("email is not null") instead of a value: NoSQL injection. No
// legitimate request to this API needs a "$" key, so they are refused outright.
const hasOperatorKey = (value, depth = 0) => {
  if (depth > 10 || value === null || typeof value !== "object") return false;
  if (Buffer.isBuffer(value)) return false;
  return Object.entries(value).some(
    ([key, child]) => key.startsWith("$") || hasOperatorKey(child, depth + 1)
  );
};

const rejectMongoOperators = (req, res, next) => {
  if (hasOperatorKey(req.body) || hasOperatorKey(req.query) || hasOperatorKey(req.params)) {
    res.status(400);
    return next(new Error("Invalid characters in request"));
  }
  next();
};

module.exports = { rejectMongoOperators, hasOperatorKey };
