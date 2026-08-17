const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, select: false }, // never returned by default
    role: {
      type: String,
      enum: ["AUTHOR", "ADMIN"],
      default: "AUTHOR",
    },
    // Only relevant for authors - links back to the seeded author_id (e.g. AUTH001)
    authorId: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
