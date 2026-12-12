// Copies only the allowed keys from a request body (skipping undefined ones).
// Passing req.body straight to Model.create/update lets a client set fields it
// shouldn't (mass assignment), e.g. a product's `sold` count or `ratings`.
const pickFields = (source, allowedFields) => {
  const picked = {};
  for (const field of allowedFields) {
    if (source && source[field] !== undefined) picked[field] = source[field];
  }
  return picked;
};

module.exports = pickFields;
