/**
 * Basic backend tests covering the "important to get right" paths:
 * login, unauthorized access, cross-author access, ticket creation,
 * admin access, status update, and AI-failure graceful degradation.
 *
 * Uses mongodb-memory-server so these run without touching a real DB.
 */
process.env.JWT_SECRET = "test-secret";
process.env.OPENAI_API_KEY = ""; // force AI calls to fail -> tests fallback behaviour

const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const request = require("supertest");

let mongod;
let app;
let User, Book, Ticket;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();

  // require after env vars are set, and avoid server.js auto-listening by
  // requiring the pieces directly instead of the full server bootstrap.
  const express = require("express");
  const cors = require("cors");
  const errorHandler = require("../middleware/errorHandler");
  const authRoutes = require("../routes/authRoutes");
  const bookRoutes = require("../routes/bookRoutes");
  const ticketRoutes = require("../routes/ticketRoutes");

  await mongoose.connect(process.env.MONGODB_URI);

  User = require("../models/User");
  Book = require("../models/Book");
  Ticket = require("../models/Ticket");

  app = express();
  app.use(cors());
  app.use(express.json());
  app.use("/api/auth", authRoutes);
  app.use("/api/books", bookRoutes);
  app.use("/api/tickets", ticketRoutes);
  app.use(errorHandler);

  const hashed = await bcrypt.hash("password123", 10);
  await User.create({ name: "Author One", email: "author1@test.com", password: hashed, role: "AUTHOR", authorId: "AUTH001" });
  await User.create({ name: "Author Two", email: "author2@test.com", password: hashed, role: "AUTHOR", authorId: "AUTH002" });
  await User.create({ name: "Admin", email: "admin@test.com", password: hashed, role: "ADMIN" });

  await Book.create({ authorId: "AUTH001", bookId: "BK001", title: "Test Book", status: "Published & Live", mrp: 300 });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

async function login(email) {
  const res = await request(app).post("/api/auth/login").send({ email, password: "password123" });
  return res.body.data.token;
}

test("login succeeds with correct credentials", async () => {
  const res = await request(app).post("/api/auth/login").send({ email: "author1@test.com", password: "password123" });
  expect(res.status).toBe(200);
  expect(res.body.success).toBe(true);
  expect(res.body.data.token).toBeDefined();
});

test("login fails with wrong password", async () => {
  const res = await request(app).post("/api/auth/login").send({ email: "author1@test.com", password: "wrong" });
  expect(res.status).toBe(401);
  expect(res.body.success).toBe(false);
});

test("unauthorized request without token is rejected", async () => {
  const res = await request(app).get("/api/tickets");
  expect(res.status).toBe(401);
});

test("author can create a ticket, and it gets fallback category/priority when AI is unavailable", async () => {
  const token = await login("author1@test.com");
  const res = await request(app)
    .post("/api/tickets")
    .set("Authorization", `Bearer ${token}`)
    .send({
      bookId: "BK001",
      subject: "Royalty not received",
      description: "I have not received my royalty payment for the last two quarters, please check.",
    });

  expect(res.status).toBe(201);
  expect(res.body.data.category).toBe("General Inquiry"); // fallback since no API key in tests
  expect(res.body.data.priority).toBe("MEDIUM"); // fallback
  expect(res.body.data.aiClassificationStatus).toBe("FAILED");
});

test("author cannot access another author's ticket", async () => {
  const token1 = await login("author1@test.com");
  const createRes = await request(app)
    .post("/api/tickets")
    .set("Authorization", `Bearer ${token1}`)
    .send({ subject: "General question", description: "Just checking something about my account settings here." });

  const ticketId = createRes.body.data._id;

  const token2 = await login("author2@test.com");
  const res = await request(app).get(`/api/tickets/${ticketId}`).set("Authorization", `Bearer ${token2}`);

  expect(res.status).toBe(403);
});

test("admin can access any ticket and update its status", async () => {
  const token1 = await login("author1@test.com");
  const createRes = await request(app)
    .post("/api/tickets")
    .set("Authorization", `Bearer ${token1}`)
    .send({ subject: "Print quality issue", description: "The pages in my author copies are misaligned and blurry." });

  const ticketId = createRes.body.data._id;

  const adminToken = await login("admin@test.com");
  const getRes = await request(app).get(`/api/tickets/${ticketId}`).set("Authorization", `Bearer ${adminToken}`);
  expect(getRes.status).toBe(200);

  const patchRes = await request(app)
    .patch(`/api/tickets/${ticketId}/status`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "IN PROGRESS" });

  expect(patchRes.status).toBe(200);
  expect(patchRes.body.data.status).toBe("IN PROGRESS");
});

test("ticket creation rejects too-short description", async () => {
  const token = await login("author1@test.com");
  const res = await request(app)
    .post("/api/tickets")
    .set("Authorization", `Bearer ${token}`)
    .send({ subject: "Hi", description: "too short" });

  expect(res.status).toBe(400);
});
