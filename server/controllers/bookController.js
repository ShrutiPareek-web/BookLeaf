const Book = require("../models/Book");
const Ticket = require("../models/Ticket");
const asyncHandler = require("../utils/asyncHandler");
const sendResponse = require("../utils/sendResponse");

// GET /api/books
// Author -> only their own books. Admin -> all books (or filter by ?authorId=)
const getBooks = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.user.role === "AUTHOR") {
    filter.authorId = req.user.authorId;
  } else if (req.query.authorId) {
    filter.authorId = req.query.authorId;
  }

  const books = await Book.find(filter).sort({ createdAt: -1 });
  sendResponse(res, 200, books);
});

// GET /api/author/dashboard-summary
// Aggregates the cards shown on the author dashboard.
const getAuthorDashboardSummary = asyncHandler(async (req, res) => {
  const authorId = req.user.authorId;
  const books = await Book.find({ authorId });

  const totalBooks = books.length;
  const publishedBooks = books.filter((b) => b.status === "Published & Live").length;
  const totalCopiesSold = books.reduce((sum, b) => sum + (b.totalCopiesSold || 0), 0);
  const totalRoyaltyEarned = books.reduce((sum, b) => sum + (b.totalRoyaltyEarned || 0), 0);
  const royaltyPaid = books.reduce((sum, b) => sum + (b.royaltyPaid || 0), 0);
  const royaltyPending = books.reduce((sum, b) => sum + (b.royaltyPending || 0), 0);

  const openTickets = await Ticket.countDocuments({
    authorId,
    status: { $in: ["OPEN", "IN PROGRESS"] },
  });

  sendResponse(res, 200, {
    totalBooks,
    publishedBooks,
    totalCopiesSold,
    totalRoyaltyEarned,
    royaltyPaid,
    royaltyPending,
    openTickets,
  });
});

module.exports = { getBooks, getAuthorDashboardSummary };
