/**
 * Validate an email address string
 * @param {string} email
 * @returns {boolean}
 */
const validateEmail = (email) => {
  // Simple regex pattern: at least one character before @ and a valid domain.
  // Accepts most common email formats. Does not perform DNS verification or
  // confirm existence of the mailbox.
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate username (3-30 chars, alphanumeric and underscores)
 * @param {string} username
 * @returns {boolean}
 */
const validateUsername = (username) => {
  // Username must be 3-30 characters long and contain only alphanumeric
  // characters and underscores. This prevents special characters that might
  // cause issues in URLs or database queries.
  const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/;
  return usernameRegex.test(username);
};

/**
 * Basic string sanitizer: trims and removes angle brackets
 * @param {any} str
 * @returns {any}
 */
const sanitizeString = (str) => {
  // Return non-strings unchanged. For strings, remove leading/trailing
  // whitespace and angle brackets (< >) to reduce the risk of simple HTML/XML
  // injection. Note: for comprehensive XSS protection, use the dedicated
  // sanitizeInput function.
  if (typeof str !== "string") return str;
  return str.trim().replace(/[<>]/g, "");
};

/**
 * Validate password minimal length
 * @param {string} password
 * @returns {boolean}
 */
const validatePassword = (password) => {
  // Password must exist and be at least 6 characters long. Longer or stronger
  // requirements (special characters, uppercase, etc.) can be added here if
  // security policies require it.
  return password && password.length >= 6;
};

/**
 * Validate a positive number (> 0)
 * @param {any} num
 * @returns {boolean}
 */
const validatePositiveNumber = (num) => {
  // Check that the input can be converted to a number and is strictly greater
  // than zero. Used for quantities, prices, and other fields that must be positive.
  return !isNaN(num) && Number(num) > 0;
};

/**
 * Validate a non-negative number (>= 0)
 * @param {any} num
 * @returns {boolean}
 */
const validateNonNegativeNumber = (num) => {
  // Check that the input can be converted to a number and is greater than or
  // equal to zero. Used for optional quantities or counts that may be zero.
  return !isNaN(num) && Number(num) >= 0;
};

module.exports = {
  validateEmail,
  validateUsername,
  sanitizeString,
  validatePassword,
  validatePositiveNumber,
  validateNonNegativeNumber,
};
