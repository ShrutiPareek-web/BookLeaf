/**
 * Wipes and reseeds the DB using the exact BookLeaf sample dataset.
 * Run with: npm run seed
 *
 * Creates:
 *  - one User (role AUTHOR) per author in the JSON, password = "password123"
 *  - one admin user: admin@bookleaf.com / password123
 *  - one Book document per book in the JSON
 */

// Fix Node.js DNS resolution for MongoDB Atlas SRV connection
require("dns").setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");

const User = require("../models/User");
const Book = require("../models/Book");
const Ticket = require("../models/Ticket");
const TicketMessage = require("../models/TicketMessage");
const InternalNote = require("../models/InternalNote");

const DEMO_PASSWORD = "password123";

async function run() {
  await connectDB();

  const dataPath = path.join(__dirname, "bookleaf_sample_data.json");
  const raw = fs.readFileSync(dataPath, "utf-8");
  const { authors } = JSON.parse(raw);

  console.log("Clearing existing data...");

  await Promise.all([
    User.deleteMany({}),
    Book.deleteMany({}),
    Ticket.deleteMany({}),
    TicketMessage.deleteMany({}),
    InternalNote.deleteMany({}),
  ]);

  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);

  console.log("Creating admin user...");

  await User.create({
    name: "BookLeaf Admin",
    email: "admin@bookleaf.com",
    password: hashedPassword,
    role: "ADMIN",
  });

  console.log(`Seeding ${authors.length} authors...`);

  for (const author of authors) {
    await User.create({
      name: author.name,
      email: author.email,
      password: hashedPassword,
      role: "AUTHOR",
      authorId: author.author_id,
    });

    for (const book of author.books) {
      await Book.create({
        authorId: author.author_id,
        bookId: book.book_id,
        title: book.title,
        isbn: book.isbn,
        genre: book.genre,
        publicationDate: book.publication_date
          ? new Date(book.publication_date)
          : null,
        status: book.status,
        mrp: book.mrp,
        authorRoyaltyPerCopy: book.author_royalty_per_copy,
        totalCopiesSold: book.total_copies_sold,
        totalRoyaltyEarned: book.total_royalty_earned,
        royaltyPaid: book.royalty_paid,
        royaltyPending: book.royalty_pending,
        lastRoyaltyPayoutDate: book.last_royalty_payout_date
          ? new Date(book.last_royalty_payout_date)
          : null,
        printPartner: book.print_partner,
        availableOn: book.available_on || [],
      });
    }
  }

  const bookCount = await Book.countDocuments();
  const userCount = await User.countDocuments();

  console.log(`Done. Seeded ${userCount} users and ${bookCount} books.`);
  console.log(
    "Demo login -> Author: priya.sharma@email.com / password123"
  );
  console.log(
    "Demo login -> Admin:  admin@bookleaf.com / password123"
  );

  process.exit(0);
}

run().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});