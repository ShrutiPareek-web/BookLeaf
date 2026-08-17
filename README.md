<<<<<<< HEAD
# BookLeaf Author Support & Communication Portal

A full-stack web app for BookLeaf Publishing's author support workflow — authors raise
tickets, GPT auto-classifies and prioritizes them, and admins manage/respond to them
with an AI-drafted response they review before sending.

Built for the BookLeaf technical assignment.

---

## 1. Project Overview

Two portals, one codebase:

- **Author Portal** — login, view own books, raise support tickets, track ticket status,
  see admin responses in real time.
- **Admin Portal** — dashboard of ticket volume/priority, filterable ticket queue,
  ticket management (status/category/priority/assignment), internal notes, AI-drafted
  responses that admins edit before sending.

## 2. Features

- Email/password auth with JWT, bcrypt password hashing, role-based access control
- Authors can only ever see their own books/tickets — enforced server-side, not just hidden in the UI
- AI (OpenAI GPT-4o-mini) auto-classifies every new ticket into one of 6 categories
- AI auto-assigns a priority (CRITICAL/HIGH/MEDIUM/LOW) based on ticket content
- AI drafts a response using ticket + book + relevant knowledge-base context — admin edits/sends, never auto-sent
- Admin can override AI category/priority at any time
- Internal notes, visible to admins only, never returned to author-facing endpoints
- Real-time ticket updates via Socket.IO (author sees admin replies with no refresh)
- Ticket creation and the rest of the app keep working even if the OpenAI API is down/rate-limited
- Seed script loads the exact provided sample dataset (10 authors, 18 books)

## 3. Tech Stack

**Frontend:** React, Vite, React Router, Tailwind CSS, Axios, Socket.IO client
**Backend:** Node.js, Express, MongoDB, Mongoose, JWT, bcrypt, Socket.IO
**AI:** OpenAI API (`openai` npm package), model configurable via env var (default: `gpt-4o-mini`, cheap and fast — plenty for classification/priority/short drafts)

## 4. Folder Structure

```
bookleaf-portal/
  server/
    controllers/     route handlers (auth, book, ticket)
    routes/           express routers
    models/           Mongoose schemas (User, Book, Ticket, TicketMessage, InternalNote)
    middleware/       JWT auth, role guard, central error handler
    services/         aiService (OpenAI wrapper), socketService, knowledgeBase
    prompts/          one file per AI task: classification, priority, response
    config/           db connection
    seed/             seed script + the provided sample dataset json
    utils/            small shared helpers (ApiError, asyncHandler, sendResponse)
    tests/            supertest + mongodb-memory-server tests
    server.js
  client/
    src/
      components/     Sidebar, Header, badges, Card, ProtectedRoute, feedback states
      layouts/        AuthorLayout, AdminLayout (sidebar + header + outlet)
      pages/
        auth/         Login
        author/        Dashboard, Books, Tickets, NewTicket, TicketDetail
        admin/          Dashboard, TicketQueue, TicketDetail
      context/        AuthContext (persists login across refresh)
      services/       api.js (axios + interceptors), socket.js
```

## 5. Installation

```bash
git clone <repo-url>
cd bookleaf-portal

# backend
cd server
npm install
cp .env.example .env   # then fill in the values, see section 6

# frontend
cd ../client
npm install
cp .env.example .env   # defaults work for local dev
```

## 6. Environment Variables

`server/.env`:

| Variable | Description |
|---|---|
| `MONGODB_URI` | Mongo connection string |
| `JWT_SECRET` | Long random string used to sign JWTs |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `OPENAI_API_KEY` | Your OpenAI API key — server-side only, **never** sent to the frontend |
| `OPENAI_MODEL` | Defaults to `gpt-4o-mini` |
| `CLIENT_URL` | Frontend origin, used for CORS + Socket.IO |
| `PORT` | Backend port, default `5000` |

`client/.env`:

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend REST base URL |
| `VITE_SOCKET_URL` | Backend Socket.IO URL |

`.env` is git-ignored in both packages — only the `.env.example` files are committed.

## 7. Database Setup

Any MongoDB instance works — local `mongod`, Docker, or Atlas. Just point `MONGODB_URI`
at it.

## 8. Seed Command

```bash
cd server
npm run seed
```

This wipes existing users/books/tickets and loads the exact provided
`bookleaf_sample_data.json` (10 authors, 18 books), plus creates one admin user.
Every seeded author's password is `password123`.

## 9. Running the Backend

```bash
cd server
npm run dev      # nodemon, restarts on change
# or
npm start
```

Runs on `http://localhost:5000`. Health check: `GET /api/health`.

## 10. Running the Frontend

```bash
cd client
npm run dev
```

Runs on `http://localhost:5173`.

## 11. API Documentation

All responses follow one shape:

```json
// success
{ "success": true, "data": { ... }, "message": "optional" }
// error
{ "success": false, "message": "Meaningful error message" }
```

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/login` | Public | Email/password login, returns JWT |
| GET | `/api/auth/me` | Authenticated | Current user info |
| GET | `/api/books` | Authenticated | Author: own books. Admin: all (optional `?authorId=`) |
| GET | `/api/books/dashboard-summary` | Author | Aggregated dashboard cards |
| GET | `/api/tickets` | Authenticated | Author: own tickets. Admin: all, with `?status=&category=&priority=&from=&to=` filters, sorted by open-first then priority then oldest-first |
| POST | `/api/tickets` | Author | Create a ticket — triggers AI classification + priority in the background |
| GET | `/api/tickets/:id` | Authenticated (owner or admin) | Full ticket + messages (+ internal notes for admin only) |
| PATCH | `/api/tickets/:id/status` | Admin | Update status |
| PATCH | `/api/tickets/:id/category` | Admin | Override AI category |
| PATCH | `/api/tickets/:id/priority` | Admin | Override AI priority |
| PATCH | `/api/tickets/:id/assign` | Admin | Assign ticket to self |
| POST | `/api/tickets/:id/messages` | Authenticated (owner or admin) | Add a message to the thread |
| POST | `/api/tickets/:id/internal-notes` | Admin | Add an internal note (never exposed to author) |
| POST | `/api/tickets/:id/ai-response` | Admin | Generate an AI draft response (does not send it) |
| GET | `/api/tickets/admin/dashboard-summary` | Admin | Aggregated admin dashboard cards |

A Postman collection can be generated by importing these routes directly, or Swagger
can be added later (see Known Limitations) — given the 5-day scope this README section
was prioritized instead.

## 12. Authentication Approach

- Email/password, bcrypt-hashed (10 salt rounds), JWT signed on login
- `protect` middleware verifies the JWT and loads the user **fresh from the DB** on every
  request — role is never trusted from the token payload alone or from anything the
  client sends
- `authorize(...roles)` middleware gates admin-only routes
- On the ticket model, every lookup checks `ticket.authorId === req.user.authorId` for
  authors — an author literally cannot pass another author's ticket ID and get data back,
  they get a 403
- Frontend persists login by storing the JWT in `localStorage` and re-validating it against
  `GET /auth/me` on every page load, not just trusting a stale cached user object

## 13. AI Integration

All AI calls live in one place: `server/services/aiService.js`. Nothing else in the
codebase talks to OpenAI directly.

- **Classification** — new ticket → `classifyTicket()` → one of the 6 fixed categories
- **Priority** — `detectPriority()` → CRITICAL/HIGH/MEDIUM/LOW, judged from ticket content
- **Response generation** — `generateResponseDraft()` → draft based on ticket + book +
  relevant knowledge base + last few messages, shown to the admin to edit before sending

## 14. Prompt Strategy

Each AI task has its own prompt builder in `server/prompts/`:

- `classificationPrompt.js` and `priorityPrompt.js` force **structured JSON output**
  (`{"category": "...", "reason": "..."}` / `{"priority": "...", "reason": "..."}`) so the
  response can be parsed and validated deterministically instead of trying to parse free text.
- `responsePrompt.js` builds a system prompt from three things: BookLeaf's tone
  guidelines, the **one** knowledge-base section relevant to the ticket's category, and the
  actual ticket/book facts — then explicitly instructs the model not to invent policies,
  dates, or numbers, and to never mention it's AI-generated.

Every AI JSON response is validated against the known enum values
(`Ticket.CATEGORIES` / `Ticket.PRIORITIES`) before being saved — if the model returns
something unexpected or malformed, it's treated as a failure and the fallback path runs.

## 15. AI Error Handling

`aiService.js` wraps every OpenAI call with:

- a 15-second timeout, so a slow AI call never blocks ticket creation
- a try/catch that **never throws back up to the controller** — each function
  (`classifyTicket`, `detectPriority`, `generateResponseDraft`) always resolves to a
  result object, with a `success: false` flag on failure
- JSON extraction that tolerates markdown code fences or stray text around the JSON
- validation against the known enum lists — an unexpected value is treated the same as
  a failure

Fallback behavior:
- Classification failure → category defaults to `General Inquiry`
- Priority failure → defaults to `MEDIUM`
- Response generation failure → returns `aiAvailable: false`, and the admin UI shows
  "AI response unavailable, please write manually" instead of a blank draft
- The ticket's `aiClassificationStatus` field is stored as `SUCCESS` or `FAILED` so the
  admin panel can flag it: *"AI classification unavailable. Please review manually."*

Ticket creation itself never depends on the AI call succeeding — the ticket is saved
first, then AI classification/priority run and just update the same document.

## 16. AI Cost Management

- **Knowledge base is split by category** (`server/services/knowledgeBase.js`). The
  response-generation prompt only injects the **one** section relevant to the ticket's
  category, not the entire KB, on every call.
- **Message history is capped** — `responsePrompt.js` only includes the last 4 messages
  of a ticket thread, not the full history, when building context for a redraft.
- Classification and priority prompts are short and single-purpose — no KB, no history,
  just the subject/description — since they don't need that context.
- `max_tokens` is capped per call type (150 for classification/priority, 500 for response
  drafts) so a runaway response can't balloon cost.
- Default model is `gpt-4o-mini`, which is inexpensive and more than sufficient for
  short-form classification/triage/drafting tasks like these.

## 17. Real-Time Architecture

Socket.IO, server-side rooms per ticket (`ticket:<id>`) plus one `admins` room:

- Clients call `join-ticket(id)` when opening a ticket detail page
- Admins call `join-admin-room()` on the ticket queue/dashboard
- When an admin sends a message or changes status/category/priority/assignment, the
  server emits `ticket-updated` to that ticket's room (so anyone viewing that ticket
  updates instantly) and `ticket-list-updated` to the `admins` room (so the queue/dashboard
  refreshes without polling)
- New ticket creation also emits to `admins`, so the queue sees it appear live

## 18. Deployment Instructions

Any Node-friendly host works. A simple path:

- **Database:** MongoDB Atlas free tier
- **Backend:** Render/Railway — set the same env vars as `.env.example`, build command
  `npm install`, start command `npm start`, then run `npm run seed` once via a one-off job/shell
- **Frontend:** Vercel/Netlify — set `VITE_API_URL`/`VITE_SOCKET_URL` to the deployed
  backend URL, build command `npm run build`, output dir `dist`
- Update `CLIENT_URL` on the backend to the deployed frontend URL (needed for CORS + sockets)

## 19. Demo Credentials

All seeded accounts use password `password123`.

- **Author:** `priya.sharma@email.com`
- **Admin:** `admin@bookleaf.com`

(Any of the other 9 seeded authors' emails work too — see `server/seed/bookleaf_sample_data.json`.)

## 20. Known Limitations

- File attachment on ticket creation is **UI only** — no actual file storage is wired up
  (explicitly marked as optional/bonus in the assignment). A real implementation would add
  S3/Cloudinary + a signed upload flow.
- No automated tests on the frontend (backend has Jest/Supertest coverage).
- No rate limiting on the API — would add `express-rate-limit` before production, especially
  around the AI-response endpoint since that's the most expensive call.
- No pagination on ticket lists — fine at seed-data scale, would need it for 1,200+
  tickets/month in production.
- Swagger/OpenAPI spec wasn't generated — the README's API section documents every
  endpoint instead, given the 5-day timeline.
- Author-side reply-to-admin is supported by the API/model (`POST /messages`) but there's
  no dedicated "reply" input in the author ticket detail UI in this build — only viewing
  the thread.

## 21. Future Improvements

- Add pagination + full-text search on the admin ticket queue
- Add file upload support for ticket attachments
- Add email notifications when a ticket gets a response
- Add a "similar past tickets" lookup to give the AI response-draft even better grounding
- Add streaming for the AI draft generation so admins see it appear token-by-token
- Add audit logging on category/priority overrides (who changed what, and from what)
- Swagger/OpenAPI generation from the route definitions

---

## Brief Write-Up

**What I prioritized:** auth + role separation first (since everything else depends on
authors never seeing each other's data), then the ticket lifecycle end-to-end including AI
classification/priority (since that's the highest-weighted evaluation criterion), then admin
response generation + real-time updates, then internal notes and polish — following the
priority order given in the brief.

**Trade-offs:** I kept the architecture intentionally simple — one Express app, no
microservices, no message queue for AI calls (they're fired synchronously right after
ticket creation, with a hard timeout so they can't hang the request). For a take-home this
is the right trade-off; in a real system processing 1,200+ books/month I'd move AI
classification to a background job/queue so ticket creation returns instantly regardless of
OpenAI's response time, and I'd add caching/batching for anything that re-runs AI on the
same ticket repeatedly.

**How I'd evolve this into production:** move AI calls to a queue (BullMQ/SQS) with retries
and a dead-letter path instead of a single inline timeout; add file storage; add pagination
and search; add structured audit logs on every admin override (useful both operationally and
for evaluating AI classification accuracy over time); and add proper monitoring on AI latency/
failure rate so degraded-mode ("AI unavailable") frequency is visible, not just handled silently.
=======
# BookLeaf
>>>>>>> 3e7cb1235f6c3a02527d720407622a8fa421145d
