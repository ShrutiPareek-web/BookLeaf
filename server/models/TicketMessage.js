const mongoose = require("mongoose");

const ticketMessageSchema = new mongoose.Schema(
  {
    ticketId: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket", required: true, index: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    senderRole: { type: String, enum: ["AUTHOR", "ADMIN"], required: true },
    message: { type: String, required: true },
    // true if this message started life as an AI draft (kept for transparency/audit, admin-only)
    wasAiDrafted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TicketMessage", ticketMessageSchema);
