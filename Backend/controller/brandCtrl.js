const Brand = require("../models/brandModel");
const createCrudHandlers = require("../utils/crudFactory");

// Admin-managed list of brands: clients can only set the title.
const handlers = createCrudHandlers(Brand, {
  label: "Brand",
  createFields: ["title"],
});

module.exports = {
  createBrand: handlers.create,
  updateBrand: handlers.update,
  deleteBrand: handlers.remove,
  getBrand: handlers.getOne,
  getallBrand: handlers.getAll,
};
