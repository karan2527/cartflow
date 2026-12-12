const mongoose = require("mongoose");
const ApiError = require("./ApiError");

// Turns the product list query string into a safe MongoDB query.
//
// Before, the whole query string was JSON-stringified, "gte" was swapped for
// "$gte", and the result was passed straight to Product.find(). That let a
// client send any operator on any field, e.g. ?title[$regex]=... or
// ?price[$where]=..., which is NoSQL injection. Now only known fields and
// operators are accepted, and the filter object is built here, by us.

const STRING_FILTERS = ["brand", "category", "tags"];
const RANGE_FILTERS = ["price", "totalrating"];
const RANGE_OPERATORS = ["gte", "gt", "lte", "lt"];
const SORT_FIELDS = ["title", "price", "createdAt", "totalrating", "sold"];
const PROJECTABLE_FIELDS = [
  "title", "slug", "description", "price", "category", "brand", "quantity",
  "sold", "images", "color", "tags", "totalrating", "ratingCount", "ratings", "createdAt", "updatedAt",
];
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 100;
const MAX_SEARCH_LENGTH = 100;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toPositiveInt = (value, name) => {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) {
    throw new ApiError(400, `${name} must be a positive whole number`);
  }
  return number;
};

const buildProductQuery = (query) => {
  const filter = {};

  for (const field of STRING_FILTERS) {
    if (query[field] === undefined || query[field] === "") continue;
    // Only plain strings: an object here (?brand[$ne]=x) would be an operator.
    if (typeof query[field] !== "string") {
      throw new ApiError(400, `Invalid ${field} filter`);
    }
    filter[field] = query[field];
  }

  if (query.color !== undefined && query.color !== "") {
    if (!mongoose.isValidObjectId(query.color)) throw new ApiError(400, "Invalid color filter");
    filter.color = query.color;
  }

  for (const field of RANGE_FILTERS) {
    const range = query[field];
    if (range === undefined) continue;
    if (typeof range !== "object" || Array.isArray(range)) {
      throw new ApiError(400, `Invalid ${field} filter`);
    }
    const condition = {};
    for (const [op, raw] of Object.entries(range)) {
      if (!RANGE_OPERATORS.includes(op)) throw new ApiError(400, `Invalid ${field} filter`);
      const number = Number(raw);
      if (typeof raw !== "string" || raw.trim() === "" || !Number.isFinite(number)) {
        throw new ApiError(400, `${field} filter must be a number`);
      }
      condition[`$${op}`] = number;
    }
    if (Object.keys(condition).length) filter[field] = condition;
  }

  // Text search on the title. The search text is escaped, so characters like
  // ".*" are matched literally instead of being treated as a regex.
  if (query.q !== undefined && query.q !== "") {
    if (typeof query.q !== "string" || query.q.length > MAX_SEARCH_LENGTH) {
      throw new ApiError(400, "Invalid search text");
    }
    filter.title = { $regex: escapeRegex(query.q.trim()), $options: "i" };
  }

  let sort = "-createdAt";
  if (query.sort !== undefined && query.sort !== "") {
    if (typeof query.sort !== "string") throw new ApiError(400, "Invalid sort");
    const parts = query.sort.split(",");
    const ok = parts.every((p) => SORT_FIELDS.includes(p.replace(/^-/, "")));
    if (!ok) throw new ApiError(400, "Invalid sort field");
    sort = parts.join(" ");
  }

  let fields = "-__v";
  if (query.fields !== undefined && query.fields !== "") {
    if (typeof query.fields !== "string") throw new ApiError(400, "Invalid fields");
    const parts = query.fields.split(",");
    if (!parts.every((p) => PROJECTABLE_FIELDS.includes(p))) {
      throw new ApiError(400, "Invalid fields");
    }
    fields = parts.join(" ");
  }

  const limit = query.limit === undefined ? DEFAULT_LIMIT : Math.min(toPositiveInt(query.limit, "limit"), MAX_LIMIT);
  const page = query.page === undefined ? 1 : toPositiveInt(query.page, "page");

  return { filter, sort, fields, limit, page, skip: (page - 1) * limit };
};

module.exports = { buildProductQuery, escapeRegex, MAX_LIMIT };
