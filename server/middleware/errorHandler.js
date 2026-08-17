const ApiError = require("../utils/ApiError");

// Any thrown error (from asyncHandler, express-validator, mongoose, etc.) ends up here.
// Frontend can always expect { success: false, message } shape.
function errorHandler(err, req, res, next) {
  let statusCode = err instanceof ApiError ? err.statusCode : 500;
  let message = err.message || "Something went wrong.";

  // Mongoose bad ObjectId
  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid ID format.";
  }

  // Mongoose duplicate key (e.g. email already used)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0];
    message = `${field ? field : "This value"} is already in use.`;
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(" ");
  }

  if (statusCode === 500) {
    // Log full error server-side, but never leak stack traces to the client.
    console.error("Unexpected error:", err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = errorHandler;
