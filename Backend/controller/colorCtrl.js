const Color = require("../models/colorModel");
const createCrudHandlers = require("../utils/crudFactory");

// Admin-managed list of colours: clients can only set the title.
const handlers = createCrudHandlers(Color, {
  label: "Color",
  createFields: ["title"],
});

module.exports = {
  createColor: handlers.create,
  updateColor: handlers.update,
  deleteColor: handlers.remove,
  getColor: handlers.getOne,
  getallColor: handlers.getAll,
};
