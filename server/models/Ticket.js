const mongoose = require("mongoose");

const CATEGORIES = [
  "Royalty & Payments",
  "ISBN & Metadata Issues",
  "Printing & Quality",
  "Distribution & Availability",
  "Book Status & Production Updates",
  "General Inquiry",
];

const PRIORITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];
const STATUSES = ["OPEN", "IN PROGRESS", "RESOLVED", "CLOSED"];

const ticketSchema = new mongoose.Schema(
  {
    authorId: { type: String, required: true, index: true }, // matches Book.authorId / User.authorId
    bookId: { type: String, default: null }, // null = "General / Account Level"
    subject: { type: String, required: true, trim: true },
    description: { type: String, required: true },

    category: { type: String, enum: CATEGORIES, default: "General Inquiry" },
    priority: { type: String, enum: PRIORITIES, default: "MEDIUM" },
    status: { type: String, enum: STATUSES, default: "OPEN" },

    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    // Set when AI classification/priority succeeded vs fell back to defaults.
    aiClassificationStatus: {
      type: String,
      enum: ["SUCCESS", "FAILED", "PENDING"],
      default: "PENDING",
    },
    aiReason: { type: String, default: "" }, // short "why" the AI picked this, shown to admin only
  },
  { timestamps: true }
);

ticketSchema.statics.CATEGORIES = CATEGORIES;
ticketSchema.statics.PRIORITIES = PRIORITIES;
ticketSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model("Ticket", ticketSchema);
