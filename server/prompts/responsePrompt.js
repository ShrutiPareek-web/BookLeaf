const { COMPANY_OVERVIEW, TONE_GUIDELINES, getRelevantKnowledge } = require("../services/knowledgeBase");

/**
 * Builds the prompt for drafting an admin-facing response.
 * Keeps cost down by:
 *  - only including the KB section relevant to the ticket's category (not the whole KB)
 *  - only including the last few prior messages, not full history
 */
function buildResponsePrompt({ ticket, book, previousMessages = [] }) {
  const relevantKb = getRelevantKnowledge(ticket.category);

  const bookInfo = book
    ? `Book: ${book.title} (ISBN ${book.isbn || "N/A"})
Status: ${book.status}
MRP: ${book.mrp !== null && book.mrp !== undefined ? "Rs." + book.mrp : "Not available yet (book in production)"}
Total copies sold: ${book.totalCopiesSold}
Total royalty earned: Rs.${book.totalRoyaltyEarned}
Royalty paid: Rs.${book.royaltyPaid}
Royalty pending: Rs.${book.royaltyPending}
Last royalty payout date: ${book.lastRoyaltyPayoutDate ? new Date(book.lastRoyaltyPayoutDate).toDateString() : "No payout yet"}
Print partner: ${book.printPartner || "N/A"}
Available on: ${(book.availableOn || []).join(", ") || "Not listed yet"}`
    : "This ticket is a General / Account Level query, not tied to a specific book.";

  const historyText =
    previousMessages.length > 0
      ? previousMessages
          .slice(-4) // only last 4 messages, no need to send the entire thread every time
          .map((m) => `${m.senderRole}: ${m.message}`)
          .join("\n")
      : "No previous messages on this ticket.";

  const system = `You are drafting a support response on behalf of BookLeaf Publishing's operations team.
${COMPANY_OVERVIEW}

Relevant policy for this ticket's category (${ticket.category}):
${relevantKb}

${TONE_GUIDELINES}

Only use the facts given to you below. Do not invent dates, numbers, or policies.
Write the response only - no subject line, no signature block, no markdown formatting, just the message body as plain text.`;

  const user = `AUTHOR'S TICKET
Subject: ${ticket.subject}
Description: ${ticket.description}
Priority: ${ticket.priority}

BOOK INFO
${bookInfo}

RECENT CONVERSATION
${historyText}

Draft the next BookLeaf support response to the author.`;

  return { system, user };
}

module.exports = buildResponsePrompt;
