/**
 * Global Express error handler. Translates common errors (Mongoose validation,
 * duplicate keys, cast errors, JWT errors) into friendly JSON responses.
 * @param {Error} err
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const errorHandler = (err, req, res, next) => {
  console.error("Error:", err);

  // Mongoose validation error: triggered when required fields are missing
  // or field values fail schema validation (e.g., wrong type, out of range).
  // Collect all error messages and return them to the client.
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: "Validation Error",
      errors,
    });
  }

  // Mongoose duplicate key error (code 11000): occurs when trying to insert
  // or update a document with a value that violates a unique index (e.g.,
  // duplicate email). Extract the field name and return a user-friendly message.
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(400).json({
      success: false,
      message: `${field} already exists`,
    });
  }

  // Mongoose cast error: occurs when attempting to convert an invalid value
  // to an ObjectId. For example, passing a non-hexadecimal string as a product id.
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid ID format",
    });
  }

  // JWT errors: token signature is invalid or does not match the secret.
  // This can happen if the token was modified or if a different secret was used.
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({
      success: false,
      message: "Invalid token",
    });
  }

  // JWT token has expired: the token was valid but the expiry timestamp
  // (iat + expiresIn) has passed.
  if (err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "Token expired",
    });
  }

  // Default error: use the status code provided by the error object or default
  // to 500. Include the stack trace in development but not in production
  // to avoid exposing implementation details to clients.
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Server Error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = errorHandler;
