const Ticket = require("../models/Ticket");
const Book = require("../models/Book");
const TicketMessage = require("../models/TicketMessage");
const InternalNote = require("../models/InternalNote");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const sendResponse = require("../utils/sendResponse");
const aiService = require("../services/aiService");
const { emitTicketUpdate, emitNewTicket } = require("../services/socketService");

// Small helper - loads a ticket and checks the current user is allowed to see it.
// Authors can only touch their own tickets, admins can touch any ticket.
async function getTicketOrFail(ticketId, user) {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) throw new ApiError(404, "Ticket not found.");

  if (user.role === "AUTHOR" && ticket.authorId !== user.authorId) {
    throw new ApiError(403, "You do not have access to this ticket.");
  }
  return ticket;
}

// GET /api/tickets
// Author -> own tickets only. Admin -> all tickets, with optional filters.
const getTickets = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.user.role === "AUTHOR") {
    filter.authorId = req.user.authorId;
  } else {
    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.authorId) filter.authorId = req.query.authorId;
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
      if (req.query.to) filter.createdAt.$lte = new Date(req.query.to);
    }
  }

  // Sort so urgent + old unresolved tickets float to the top:
  // priority rank first (critical > high > medium > low), then oldest first.
  const priorityRank = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  let tickets = await Ticket.find(filter).lean();

  tickets.sort((a, b) => {
    const openA = a.status === "OPEN" || a.status === "IN PROGRESS";
    const openB = b.status === "OPEN" || b.status === "IN PROGRESS";
    if (openA !== openB) return openA ? -1 : 1; // open tickets first
    const rankDiff = priorityRank[a.priority] - priorityRank[b.priority];
    if (rankDiff !== 0) return rankDiff;
    return new Date(a.createdAt) - new Date(b.createdAt); // oldest first
  });

  sendResponse(res, 200, tickets);
});

// GET /api/tickets/:id
const getTicketById = asyncHandler(async (req, res) => {
  const ticket = await getTicketOrFail(req.params.id, req.user);

  const messages = await TicketMessage.find({ ticketId: ticket._id }).sort({ createdAt: 1 });

  let internalNotes = [];
  if (req.user.role === "ADMIN") {
    // Internal notes must NEVER be visible to authors - only fetched/attached for admins.
    internalNotes = await InternalNote.find({ ticketId: ticket._id })
      .populate("adminId", "name")
      .sort({ createdAt: -1 });
  }

  const book = ticket.bookId ? await Book.findOne({ bookId: ticket.bookId }) : null;

  sendResponse(res, 200, { ticket, messages, internalNotes, book });
});

// POST /api/tickets
const createTicket = asyncHandler(async (req, res) => {
  const { bookId, subject, description } = req.body;

  if (!subject || subject.trim().length < 3) {
    throw new ApiError(400, "Subject is required.");
  }
  if (!description || description.trim().length < 20) {
    throw new ApiError(400, "Description must be at least 20 characters.");
  }

  // If a book was selected, verify it actually belongs to this author.
  if (bookId) {
    const book = await Book.findOne({ bookId, authorId: req.user.authorId });
    if (!book) {
      throw new ApiError(400, "Selected book was not found on your account.");
    }
  }

  const ticket = await Ticket.create({
    authorId: req.user.authorId,
    bookId: bookId || null,
    subject: subject.trim(),
    description: description.trim(),
    status: "OPEN",
    aiClassificationStatus: "PENDING",
  });

  // AI classification + priority happen right after creation, but must never
  // block or break ticket creation itself if the AI call fails.
  const classification = await aiService.classifyTicket({ subject, description });
  const priorityResult = await aiService.detectPriority({
    subject,
    description,
    category: classification.category,
  });

  ticket.category = classification.category;
  ticket.priority = priorityResult.priority;
  ticket.aiClassificationStatus = classification.success && priorityResult.success ? "SUCCESS" : "FAILED";
  ticket.aiReason = [classification.reason, priorityResult.reason].filter(Boolean).join(" ");
  await ticket.save();

  // Also save the original description as the first thread message so the
  // ticket detail page can render "My Query" the same way as later replies.
  await TicketMessage.create({
    ticketId: ticket._id,
    senderId: req.user._id,
    senderRole: "AUTHOR",
    message: description.trim(),
  });

  emitNewTicket({ ticketId: ticket._id, status: ticket.status, priority: ticket.priority });

  sendResponse(res, 201, ticket, "Ticket submitted successfully.");
});

// PATCH /api/tickets/:id/status  { status }
const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!Ticket.STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${Ticket.STATUSES.join(", ")}`);
  }

  const ticket = await getTicketOrFail(req.params.id, req.user);
  if (req.user.role !== "ADMIN") throw new ApiError(403, "Only admins can change ticket status.");

  ticket.status = status;
  await ticket.save();

  emitTicketUpdate(ticket._id, { status: ticket.status });
  sendResponse(res, 200, ticket);
});

// PATCH /api/tickets/:id/category  { category }
const updateCategory = asyncHandler(async (req, res) => {
  const { category } = req.body;
  if (!Ticket.CATEGORIES.includes(category)) {
    throw new ApiError(400, `Category must be one of: ${Ticket.CATEGORIES.join(", ")}`);
  }
  if (req.user.role !== "ADMIN") throw new ApiError(403, "Only admins can change category.");

  const ticket = await getTicketOrFail(req.params.id, req.user);
  ticket.category = category;
  await ticket.save();

  emitTicketUpdate(ticket._id, { category: ticket.category });
  sendResponse(res, 200, ticket);
});

// PATCH /api/tickets/:id/priority  { priority }
const updatePriority = asyncHandler(async (req, res) => {
  const { priority } = req.body;
  if (!Ticket.PRIORITIES.includes(priority)) {
    throw new ApiError(400, `Priority must be one of: ${Ticket.PRIORITIES.join(", ")}`);
  }
  if (req.user.role !== "ADMIN") throw new ApiError(403, "Only admins can change priority.");

  const ticket = await getTicketOrFail(req.params.id, req.user);
  ticket.priority = priority;
  await ticket.save();

  emitTicketUpdate(ticket._id, { priority: ticket.priority });
  sendResponse(res, 200, ticket);
});

// PATCH /api/tickets/:id/assign  (assigns to the logged-in admin)
const assignTicket = asyncHandler(async (req, res) => {
  if (req.user.role !== "ADMIN") throw new ApiError(403, "Only admins can assign tickets.");

  const ticket = await getTicketOrFail(req.params.id, req.user);
  ticket.assignedTo = req.user._id;
  await ticket.save();

  emitTicketUpdate(ticket._id, { assignedTo: req.user._id });
  sendResponse(res, 200, ticket);
});

// POST /api/tickets/:id/messages  { message }
// Used by admins to send a real response to the author (and, in principle, by
// authors to reply/add more info - the schema supports both).
const addMessage = asyncHandler(async (req, res) => {
  const { message, wasAiDrafted } = req.body;
  if (!message || !message.trim()) {
    throw new ApiError(400, "Message cannot be empty.");
  }

  const ticket = await getTicketOrFail(req.params.id, req.user);

  const newMessage = await TicketMessage.create({
    ticketId: ticket._id,
    senderId: req.user._id,
    senderRole: req.user.role,
    message: message.trim(),
    wasAiDrafted: !!wasAiDrafted,
  });

  // Sensible default workflow: admin replying moves ticket to IN PROGRESS if
  // it was still OPEN. Doesn't override RESOLVED/CLOSED.
  if (req.user.role === "ADMIN" && ticket.status === "OPEN") {
    ticket.status = "IN PROGRESS";
    await ticket.save();
  }

  emitTicketUpdate(ticket._id, {
    newMessage,
    status: ticket.status,
  });

  sendResponse(res, 201, newMessage);
});

// POST /api/tickets/:id/internal-notes  { note }
const addInternalNote = asyncHandler(async (req, res) => {
  if (req.user.role !== "ADMIN") throw new ApiError(403, "Only admins can add internal notes.");

  const { note } = req.body;
  if (!note || !note.trim()) throw new ApiError(400, "Note cannot be empty.");

  const ticket = await getTicketOrFail(req.params.id, req.user);

  const internalNote = await InternalNote.create({
    ticketId: ticket._id,
    adminId: req.user._id,
    note: note.trim(),
  });

  sendResponse(res, 201, internalNote);
});

// POST /api/tickets/:id/ai-response
// Generates (or regenerates) an AI draft response for the admin to review.
// This never gets sent automatically - it's returned to the admin to edit and
// explicitly click "Send" (which just calls POST /messages separately).
const generateAiResponse = asyncHandler(async (req, res) => {
  if (req.user.role !== "ADMIN") throw new ApiError(403, "Only admins can generate AI responses.");

  const ticket = await getTicketOrFail(req.params.id, req.user);
  const book = ticket.bookId ? await Book.findOne({ bookId: ticket.bookId }) : null;
  const previousMessages = await TicketMessage.find({ ticketId: ticket._id }).sort({ createdAt: 1 });

  const result = await aiService.generateResponseDraft({ ticket, book, previousMessages });

  if (!result.success) {
    return sendResponse(
      res,
      200,
      { draft: "", aiAvailable: false },
      "AI response generation unavailable. Please write a response manually."
    );
  }

  sendResponse(res, 200, { draft: result.draft, aiAvailable: true });
});

// GET /api/admin/dashboard-summary
const getAdminDashboardSummary = asyncHandler(async (req, res) => {
  const [total, open, inProgress, resolved, critical, high] = await Promise.all([
    Ticket.countDocuments({}),
    Ticket.countDocuments({ status: "OPEN" }),
    Ticket.countDocuments({ status: "IN PROGRESS" }),
    Ticket.countDocuments({ status: "RESOLVED" }),
    Ticket.countDocuments({ priority: "CRITICAL" }),
    Ticket.countDocuments({ priority: "HIGH" }),
  ]);

  sendResponse(res, 200, {
    totalTickets: total,
    openTickets: open,
    inProgressTickets: inProgress,
    resolvedTickets: resolved,
    criticalTickets: critical,
    highPriorityTickets: high,
  });
});

module.exports = {
  getTickets,
  getTicketById,
  createTicket,
  updateStatus,
  updateCategory,
  updatePriority,
  assignTicket,
  addMessage,
  addInternalNote,
  generateAiResponse,
  getAdminDashboardSummary,
};
