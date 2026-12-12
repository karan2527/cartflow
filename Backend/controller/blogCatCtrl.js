const Category = require("../models/blogCatModel");
const createCrudHandlers = require("../utils/crudFactory");

// Admin-managed list of blog categories: clients can only set the title.
const handlers = createCrudHandlers(Category, {
  label: "Category",
  createFields: ["title"],
});

module.exports = {
  createCategory: handlers.create,
  updateCategory: handlers.update,
  deleteCategory: handlers.remove,
  getCategory: handlers.getOne,
  getallCategory: handlers.getAll,
};
