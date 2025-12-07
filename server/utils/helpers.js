/**
 * Generate a signed JWT for a user id.
 * @param {string} id - user id
 * @returns {string} signed JWT
 */
const generateToken = (id) => {
  const jwt = require("jsonwebtoken");
  // Create a JWT with the user's id as the payload. The token is signed
  // using JWT_SECRET and has an expiry set by JWT_EXPIRES_IN (default: 7d).
  // Tokens must be included in requests to protected endpoints for authentication.
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

/**
 * Set authentication cookie on response
 * @param {import('express').Response} res
 * @param {string} token
 */
const setCookieToken = (res, token) => {
  const cookieOptions = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    // httpOnly prevents JavaScript from accessing the cookie, reducing XSS vulnerability
    httpOnly: true,
    // secure flag ensures the cookie is only sent over HTTPS in production
    secure: process.env.NODE_ENV === "production",
    // sameSite: strict prevents the cookie from being sent in cross-site requests,
    // reducing CSRF attack surface
    sameSite: "strict",
  };

  res.cookie("token", token, cookieOptions);
};

/**
 * Clear auth cookie (quick expire)
 * @param {import('express').Response} res
 */
const clearCookieToken = (res) => {
  // Set an expired cookie with an empty value to remove the token from the
  // client's browser. The 10-second expiry ensures the cookie is quickly
  // garbage-collected by the client.
  res.cookie("token", "none", {
    expires: new Date(Date.now() + 10 * 1000), // 10 seconds
    httpOnly: true,
  });
};

/**
 * Format a date to YYYY-MM-DD
 * @param {Date|string|number} date
 * @returns {string}
 */
const formatDate = (date) => {
  // Convert the input to a JavaScript Date, then extract the ISO string
  // representation (YYYY-MM-DDTHH:mm:ss.sssZ) and take only the date portion
  // before the "T" separator.
  return new Date(date).toISOString().split("T")[0];
};

/**
 * Format a time portion from a date
 * @param {Date|string|number} date
 * @returns {string}
 */
const formatTime = (date) => {
  // Convert the input to a JavaScript Date and extract the time portion
  // (HH:mm:ss) by calling toTimeString() and taking the first component
  // before the timezone offset.
  return new Date(date).toTimeString().split(" ")[0];
};

module.exports = {
  generateToken,
  setCookieToken,
  clearCookieToken,
  formatDate,
  formatTime,
};
