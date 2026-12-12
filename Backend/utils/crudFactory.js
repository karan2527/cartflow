const asyncHandler = require("express-async-handler");
const ApiError = require("./ApiError");
const validateMongoDbId = require("./validateMongoDbId");
const pickFields = require("./pickFields");

// Brand, colour, product category, blog category, coupon and enquiry all had
// five copy-pasted handlers. This builds them once, with:
// - only `createFields` / `updateFields` taken from the body (no mass assignment)
// - schema validators also run on updates
// - 404 when the document doesn't exist, 400 for bad ids
//   (validation, cast and duplicate-key errors are mapped in errorHandler)
const createCrudHandlers = (Model, { label, createFields, updateFields = createFields, validate }) => {
  const notFound = () => new ApiError(404, `${label} not found`);

  const create = asyncHandler(async (req, res) => {
    const data = pickFields(req.body, createFields);
    if (validate) validate(data, { isCreate: true });
    const doc = await Model.create(data);
    res.status(201).json(doc);
  });

  const update = asyncHandler(async (req, res) => {
    const { id } = req.params;
    validateMongoDbId(id);
    const data = pickFields(req.body, updateFields);
    if (validate) validate(data, { isCreate: false });
    const doc = await Model.findByIdAndUpdate(id, data, { returnDocument: "after", runValidators: true });
    if (!doc) throw notFound();
    res.json(doc);
  });

  const remove = asyncHandler(async (req, res) => {
    const { id } = req.params;
    validateMongoDbId(id);
    const doc = await Model.findByIdAndDelete(id);
    if (!doc) throw notFound();
    res.json(doc);
  });

  const getOne = asyncHandler(async (req, res) => {
    const { id } = req.params;
    validateMongoDbId(id);
    const doc = await Model.findById(id);
    if (!doc) throw notFound();
    res.json(doc);
  });

  const getAll = asyncHandler(async (req, res) => {
    res.json(await Model.find());
  });

  return { create, update, remove, getOne, getAll };
};

module.exports = createCrudHandlers;
