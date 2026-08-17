// Keeps every success response in the same shape: { success: true, data: ... }
function sendResponse(res, statusCode, data, message) {
  return res.status(statusCode).json({
    success: true,
    message: message || undefined,
    data,
  });
}

module.exports = sendResponse;
