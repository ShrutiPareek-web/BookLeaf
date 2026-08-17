const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/ticketController");

router.get("/", protect, ctrl.getTickets);
router.post("/", protect, authorize("AUTHOR"), ctrl.createTicket);

router.get("/admin/dashboard-summary", protect, authorize("ADMIN"), ctrl.getAdminDashboardSummary);

router.get("/:id", protect, ctrl.getTicketById);
router.patch("/:id/status", protect, authorize("ADMIN"), ctrl.updateStatus);
router.patch("/:id/category", protect, authorize("ADMIN"), ctrl.updateCategory);
router.patch("/:id/priority", protect, authorize("ADMIN"), ctrl.updatePriority);
router.patch("/:id/assign", protect, authorize("ADMIN"), ctrl.assignTicket);

router.post("/:id/messages", protect, ctrl.addMessage);
router.post("/:id/internal-notes", protect, authorize("ADMIN"), ctrl.addInternalNote);
router.post("/:id/ai-response", protect, authorize("ADMIN"), ctrl.generateAiResponse);

module.exports = router;
