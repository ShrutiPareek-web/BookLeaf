// A small helper so controllers can just do `throw new ApiError(404, "Not found")`
// instead of manually building error responses everywhere.
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = ApiError;
