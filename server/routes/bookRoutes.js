const express = require("express");
const router = express.Router();
const { getBooks, getAuthorDashboardSummary } = require("../controllers/bookController");
const { protect, authorize } = require("../middleware/auth");

router.get("/", protect, getBooks);
router.get("/dashboard-summary", protect, authorize("AUTHOR"), getAuthorDashboardSummary);

module.exports = router;
