const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
  {
    authorId: { type: String, required: true, index: true }, // e.g. AUTH001
    bookId: { type: String, required: true, unique: true }, // e.g. BK001
    title: { type: String, required: true },
    isbn: { type: String },
    genre: { type: String },
    publicationDate: { type: Date, default: null },
    status: { type: String, required: true }, // e.g. "Published & Live", "In Production - Cover Design"
    mrp: { type: Number, default: null },
    authorRoyaltyPerCopy: { type: Number, default: null },
    totalCopiesSold: { type: Number, default: 0 },
    totalRoyaltyEarned: { type: Number, default: 0 },
    royaltyPaid: { type: Number, default: 0 },
    royaltyPending: { type: Number, default: 0 },
    lastRoyaltyPayoutDate: { type: Date, default: null },
    printPartner: { type: String, default: null },
    availableOn: { type: [String], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Book", bookSchema);
