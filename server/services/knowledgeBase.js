/**
 * BookLeaf's support knowledge base, kept as plain data (not hardcoded inside
 * a controller) so it's easy to edit and easy to reason about.
 *
 * It's split by category on purpose - see aiService.getRelevantKnowledge().
 * We only ever inject the ONE section relevant to a ticket's category into
 * the response-generation prompt, instead of dumping the whole KB every time.
 * That keeps token usage (and cost) down and also keeps the model focused.
 */

const COMPANY_OVERVIEW = `BookLeaf Publishing is a self-publishing company operating in India and the US.
Packages: Standard Free (no upfront cost) and Bestseller Breakthrough (premium, paid, includes marketing/distribution add-ons).
BookLeaf handles cover design, typesetting, ISBN assignment, printing, distribution, and royalty management.
In-house printing facility and warehouse is in Delhi. Print partners: Repro India, Epitome Books.`;

const KNOWLEDGE_BY_CATEGORY = {
  "Royalty & Payments": `Royalty policy:
- 80/20 split: 80% of net profit goes to the author, 20% to BookLeaf.
- Net profit = MRP - printing cost - platform commission - shipping.
- Royalties are calculated quarterly and paid within 45 days of the quarter ending.
- Minimum payout threshold is Rs.1,000. Amounts below that roll over to the next quarter.
- Payouts go via the bank account linked in the author's dashboard.
- Authors can see a full sales/royalty breakdown per platform in their dashboard.`,

  "ISBN & Metadata Issues": `ISBN policy:
- Every BookLeaf book gets a unique ISBN registered under BookLeaf's publisher imprint.
- Wrong/duplicate ISBN issues are treated as HIGH priority and escalated to the production team immediately.
- Give the author a ~48 hour resolution timeline for ISBN escalations.`,

  "Printing & Quality": `Printing & quality policy:
- Standard print turnaround is 5-7 business days from order confirmation.
- In-house handles most orders; overflow/special formats go to Repro India or Epitome Books.
- Quality complaints (misprints, binding defects, color issues) require the author to share photos for verification.
- Verified defects get a free reprint. Reprint timeline is 5-7 business days.`,

  "Distribution & Availability": `Distribution policy:
- Books are listed on Amazon India, Flipkart, Amazon US, Amazon UK, and the BookLeaf Store.
- New listings usually go live 7-10 business days after publication is complete.
- "Unavailable" listings are almost always a stock sync issue - a re-sync can be triggered and usually resolves in 24-48 hours.`,

  "Book Status & Production Updates": `Production stages (in order):
Manuscript Received -> Editing -> Cover Design -> Typesetting -> Proofreading -> ISBN Assignment -> Printing -> Distribution Setup -> Published & Live.
Delays most commonly happen at Cover Design (waiting on author approval) and Proofreading (revision rounds).
When answering, use the book's ACTUAL current status field rather than guessing.`,

  "General Inquiry": `General account info:
- Authors can request metadata changes (description, etc.) via dashboard or email; changes usually reflect on platforms within 3-5 business days.
- For anything not covered by a specific policy, be honest that a human team member will follow up.`,
};

const TONE_GUIDELINES = `Tone rules for every response:
- Be empathetic and professional. Authors are partners, not "customers" to manage.
- Acknowledge the author's concern first, before explaining anything.
- Be specific - use real numbers/dates/statuses from the ticket and book data given to you. Do not use vague reassurances.
- If something is BookLeaf's fault (late royalty, ISBN mistake, etc), own it plainly - no corporate deflection.
- If it needs escalation, give a concrete timeline (e.g. "within 48 hours"), never an open-ended promise.
- Always end with one clear next step.
- Never invent a policy, date, or number that wasn't given to you.
- Never mention that this response was written by AI.`;

function getRelevantKnowledge(category) {
  return KNOWLEDGE_BY_CATEGORY[category] || KNOWLEDGE_BY_CATEGORY["General Inquiry"];
}

module.exports = {
  COMPANY_OVERVIEW,
  TONE_GUIDELINES,
  getRelevantKnowledge,
};
