// Wraps an async controller so any thrown/rejected error goes straight to
// the express error middleware, instead of writing try/catch in every controller.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
