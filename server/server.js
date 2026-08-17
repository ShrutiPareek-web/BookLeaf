require("dns").setServers(["8.8.8.8", "8.8.4.4"]);
require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const connectDB = require("./config/db");
const errorHandler = require("./middleware/errorHandler");
const { initSocket } = require("./services/socketService");

const authRoutes = require("./routes/authRoutes");
const bookRoutes = require("./routes/bookRoutes");
const ticketRoutes = require("./routes/ticketRoutes");

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ success: true, message: "BookLeaf API is running" }));

app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/tickets", ticketRoutes);

// 404 for unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "Route not found." });
});

app.use(errorHandler);

const server = http.createServer(app);
initSocket(server, process.env.CLIENT_URL || "http://localhost:5173");

const PORT = process.env.PORT || 5000;

// Don't start listening until Mongo is actually connected.
connectDB().then(() => {
  server.listen(PORT, () => console.log(`BookLeaf server running on port ${PORT}`));
});

module.exports = app; // exported for supertest
