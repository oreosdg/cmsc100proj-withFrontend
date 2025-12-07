const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Authentication middleware that verifies JWTs from cookies or Authorization header.
 * On success attaches `req.user` (user object without password).
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {Promise<void>}
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in cookies. The token is set as an HTTP-only cookie
    // during login/registration, so it is automatically sent with every
    // request to the same domain.
    if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    // Check for token in Authorization header (Bearer token). This is used
    // for non-browser clients (mobile apps, CLI, etc.) that cannot use cookies.
    // The header format is: "Authorization: Bearer <token>"
    if (
      !token &&
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    // If no token is found in either location, the request is unauthenticated.
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized to access this route",
      });
    }

    try {
      // Verify the token's signature and expiry using the secret key stored
      // in the environment. jwt.verify will throw if the token is invalid or
      // expired.
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Retrieve the user from the database using the user id embedded in
      // the token. We exclude the password field for security (select: "-password").
      req.user = await User.findById(decoded.id).select("-password");

      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "User not found",
        });
      }

      // Attach the user object to the request so downstream route handlers
      // can access the authenticated user's information.
      next();
    } catch (error) {
      // Token verification failed (invalid signature, expired, etc.)
      return res.status(401).json({
        success: false,
        message: "Token is invalid or has expired",
      });
    }
  } catch (error) {
    // Unexpected server error during authentication processing
    return res.status(500).json({
      success: false,
      message: "Server error during authentication",
      error: error.message,
    });
  }
};

module.exports = { protect };
