const { Ticket } = (() => ({ Ticket: require("../models/Ticket") }))();

function buildClassificationPrompt({ subject, description }) {
  const categories = Ticket.CATEGORIES.join(", ");

  const system = `You are a classifier for BookLeaf Publishing's author support tickets.
Read the ticket and respond with ONLY a JSON object, no markdown, no extra text.
The "category" field must be EXACTLY one of these values: ${categories}.
Format: {"category": "...", "reason": "one short sentence"}`;

  const user = `Subject: ${subject}\nDescription: ${description}`;

  return { system, user };
}

module.exports = buildClassificationPrompt;
