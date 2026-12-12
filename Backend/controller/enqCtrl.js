const Enquiry = require("../models/enqModel");
const createCrudHandlers = require("../utils/crudFactory");

// The public contact form can only send the message fields; the status
// (Submitted / Contacted / In Progress / Resolved) is changed by admins only.
const handlers = createCrudHandlers(Enquiry, {
  label: "Enquiry",
  createFields: ["name", "email", "mobile", "comment"],
  updateFields: ["status"],
});

module.exports = {
  createEnquiry: handlers.create,
  updateEnquiry: handlers.update,
  deleteEnquiry: handlers.remove,
  getEnquiry: handlers.getOne,
  getallEnquiry: handlers.getAll,
};
