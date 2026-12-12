const express = require("express");
const {
  createEnquiry,
  updateEnquiry,
  deleteEnquiry,
  getEnquiry,
  getallEnquiry,
} = require("../controller/enqCtrl");
const { authMiddleware, isAdmin } = require("../middlewares/authMiddleware");
const router = express.Router();

router.post("/", createEnquiry);
router.put("/:id", authMiddleware, isAdmin, updateEnquiry);
router.delete("/:id", authMiddleware, isAdmin, deleteEnquiry);
// Enquiries contain customers' names, emails and phone numbers: admin only.
router.get("/:id", authMiddleware, isAdmin, getEnquiry);
router.get("/", authMiddleware, isAdmin, getallEnquiry);

module.exports = router;
