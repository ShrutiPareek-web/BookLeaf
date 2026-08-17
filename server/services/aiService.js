const OpenAI = require("openai");
const Ticket = require("../models/Ticket");
const buildClassificationPrompt = require("../prompts/classificationPrompt");
const buildPriorityPrompt = require("../prompts/priorityPrompt");
const buildResponsePrompt = require("../prompts/responsePrompt");

// Single client, reused across requests.
let client = null;

function getClient() {
  if (!process.env.OPENAI_API_KEY) return null;

  if (!client) {
    client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  return client;
}

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

// ---------------------------------------------------------
// OPENAI CALL
// ---------------------------------------------------------

async function callOpenAI({ system, user, maxTokens = 300 }) {
  const openai = getClient();

  if (!openai) {
    throw new Error("OPENAI_API_KEY not configured");
  }

  const withTimeout = (promise, ms) =>
    Promise.race([
      promise,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("AI request timed out")), ms)
      ),
    ]);

  const response = await withTimeout(
    openai.chat.completions.create({
      model: MODEL,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    15000
  );

  return response.choices?.[0]?.message?.content?.trim() || "";
}

// ---------------------------------------------------------
// JSON HELPER
// ---------------------------------------------------------

function extractJson(text) {
  const cleaned = text.replace(/```json|```/g, "").trim();

  const match = cleaned.match(/\{[\s\S]*\}/);

  if (!match) {
    throw new Error("No JSON object found in AI response");
  }

  return JSON.parse(match[0]);
}

// ---------------------------------------------------------
// FREE LOCAL CLASSIFICATION FALLBACK
// ---------------------------------------------------------

function localClassifyTicket({ subject = "", description = "" }) {
  const text = `${subject} ${description}`.toLowerCase();

  if (
    text.includes("payment") ||
    text.includes("refund") ||
    text.includes("money") ||
    text.includes("charge") ||
    text.includes("royalty")
  ) {
    return {
      category: "Payment & Royalty",
      reason:
        "The ticket appears to be related to payment, refund, charge, or royalty.",
      success: true,
    };
  }

  if (
    text.includes("book") ||
    text.includes("isbn") ||
    text.includes("publication") ||
    text.includes("publish")
  ) {
    return {
      category: "Book & Publishing",
      reason:
        "The ticket appears to be related to a book or publishing issue.",
      success: true,
    };
  }

  if (
    text.includes("account") ||
    text.includes("login") ||
    text.includes("password") ||
    text.includes("email")
  ) {
    return {
      category: "Account & Login",
      reason:
        "The ticket appears to be related to account or login access.",
      success: true,
    };
  }

  if (
    text.includes("technical") ||
    text.includes("error") ||
    text.includes("bug") ||
    text.includes("website") ||
    text.includes("portal") ||
    text.includes("not working")
  ) {
    return {
      category: "Technical Support",
      reason:
        "The ticket appears to be related to a technical problem.",
      success: true,
    };
  }

  return {
    category: "General Inquiry",
    reason: "The ticket does not clearly match another category.",
    success: true,
  };
}

// ---------------------------------------------------------
// FREE LOCAL PRIORITY FALLBACK
// ---------------------------------------------------------

function localDetectPriority({ subject = "", description = "" }) {
  const text = `${subject} ${description}`.toLowerCase();

  const urgentWords = [
    "urgent",
    "critical",
    "immediately",
    "asap",
    "emergency",
    "blocked",
    "cannot login",
    "not working",
    "lost",
    "fraud",
    "unauthorized",
  ];

  const highWords = [
    "failed",
    "failure",
    "error",
    "issue",
    "problem",
    "refund",
    "payment",
  ];

  if (urgentWords.some((word) => text.includes(word))) {
    return {
      priority: "HIGH",
      reason: "The ticket contains urgent or blocking language.",
      success: true,
    };
  }

  if (highWords.some((word) => text.includes(word))) {
    return {
      priority: "MEDIUM",
      reason: "The ticket contains an issue that requires attention.",
      success: true,
    };
  }

  return {
    priority: "LOW",
    reason: "No urgent indicators were detected.",
    success: true,
  };
}

// ---------------------------------------------------------
// FREE LOCAL RESPONSE GENERATION
// ---------------------------------------------------------

function localGenerateResponse({ ticket }) {
  const category = ticket?.category || "General Inquiry";

  let response =
    "Hello,\n\nThank you for contacting BookLeaf Support. We have received your request and our team will review it.";

  if (category === "Payment & Royalty") {
    response =
      "Hello,\n\nThank you for contacting BookLeaf Support. We understand that your query is related to payment or royalty. Our team will review the relevant transaction details and get back to you with an update.";
  } else if (category === "Book & Publishing") {
    response =
      "Hello,\n\nThank you for contacting BookLeaf Support. We understand that your query is related to your book or publishing process. Our team will review the details and assist you further.";
  } else if (category === "Account & Login") {
    response =
      "Hello,\n\nThank you for contacting BookLeaf Support. We understand that you are facing an account or login-related issue. Please ensure that you are using the registered email address, and our team will assist you further.";
  } else if (category === "Technical Support") {
    response =
      "Hello,\n\nThank you for contacting BookLeaf Support. We understand that you are facing a technical issue. Our team will review the problem and help resolve it as soon as possible.";
  }

  response +=
    "\n\nWe appreciate your patience and will keep you updated.\n\nRegards,\nBookLeaf Support";

  return {
    draft: response,
    success: true,
  };
}

// ---------------------------------------------------------
// CLASSIFICATION
// ---------------------------------------------------------

async function classifyTicket({ subject, description }) {
  try {
    const { system, user } = buildClassificationPrompt({
      subject,
      description,
    });

    const raw = await callOpenAI({
      system,
      user,
      maxTokens: 150,
    });

    const parsed = extractJson(raw);

    if (!Ticket.CATEGORIES.includes(parsed.category)) {
      throw new Error(`AI returned unexpected category: ${parsed.category}`);
    }

    return {
      category: parsed.category,
      reason: parsed.reason || "",
      success: true,
    };
  } catch (err) {
    console.warn(
      "OpenAI classification unavailable, using free local fallback:",
      err.message
    );

    return localClassifyTicket({
      subject,
      description,
    });
  }
}

// ---------------------------------------------------------
// PRIORITY
// ---------------------------------------------------------

async function detectPriority({
  subject,
  description,
  category,
}) {
  try {
    const { system, user } = buildPriorityPrompt({
      subject,
      description,
      category,
    });

    const raw = await callOpenAI({
      system,
      user,
      maxTokens: 150,
    });

    const parsed = extractJson(raw);

    if (!Ticket.PRIORITIES.includes(parsed.priority)) {
      throw new Error(
        `AI returned unexpected priority: ${parsed.priority}`
      );
    }

    return {
      priority: parsed.priority,
      reason: parsed.reason || "",
      success: true,
    };
  } catch (err) {
    console.warn(
      "OpenAI priority detection unavailable, using free local fallback:",
      err.message
    );

    return localDetectPriority({
      subject,
      description,
    });
  }
}

// ---------------------------------------------------------
// RESPONSE GENERATION
// ---------------------------------------------------------

async function generateResponseDraft({
  ticket,
  book,
  previousMessages,
}) {
  try {
    const { system, user } = buildResponsePrompt({
      ticket,
      book,
      previousMessages,
    });

    const draft = await callOpenAI({
      system,
      user,
      maxTokens: 500,
    });

    if (!draft) {
      throw new Error("Empty draft returned");
    }

    return {
      draft,
      success: true,
    };
  } catch (err) {
    console.warn(
      "OpenAI response generation unavailable, using free local fallback:",
      err.message
    );

    return localGenerateResponse({
      ticket,
    });
  }
}

module.exports = {
  classifyTicket,
  detectPriority,
  generateResponseDraft,
};