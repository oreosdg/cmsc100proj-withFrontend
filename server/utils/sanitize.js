/**
 * Sanitize input to help prevent XSS attacks by removing script tags,
 * `javascript:` protocols and inline event handlers.
 * @param {any} input
 * @returns {any} sanitized value
 */
const sanitizeInput = (input) => {
  // Only process strings; return other types unchanged
  if (typeof input !== "string") {
    return input;
  }

  // Remove <script> tags and any content between them. Uses a global case-insensitive
  // regex to match opening script tags, any content (including nested tags), and
  // the closing script tag.
  let sanitized = input.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    ""
  );
  // Remove javascript: protocol URLs that could be used in href or src attributes
  sanitized = sanitized.replace(/javascript:/gi, "");

  // Remove on* event handlers (onerror, onclick, onload, etc.). This regex
  // catches both quoted and unquoted attribute values (e.g., onerror='...' or onerror=...).
  sanitized = sanitized.replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, "");
  sanitized = sanitized.replace(/\s*on\w+\s*=\s*[^\s>]*/gi, "");

  return sanitized.trim();
};

/**
 * Sanitize product fields (name, description) when present
 * @param {Object} productData
 * @returns {Object}
 */
const sanitizeProduct = (productData) => {
  // Spread the original data and selectively sanitize string fields. Only
  // sanitize productName and productDescription if they are strings; leave
  // other fields (price, quantity, type) untouched.
  return {
    ...productData,
    productName:
      productData.productName && typeof productData.productName === "string"
        ? sanitizeInput(productData.productName)
        : productData.productName,
    productDescription:
      productData.productDescription &&
      typeof productData.productDescription === "string"
        ? sanitizeInput(productData.productDescription)
        : productData.productDescription,
  };
};

/**
 * Sanitize user fields (firstName, lastName, middleName) when present
 * @param {Object} userData
 * @returns {Object}
 */
const sanitizeUser = (userData) => {
  // Spread the original data and selectively sanitize name fields. Only
  // sanitize firstName, lastName, and middleName if they are strings; leave
  // other fields (email, username, password, userType) untouched.
  return {
    ...userData,
    firstName:
      userData.firstName && typeof userData.firstName === "string"
        ? sanitizeInput(userData.firstName)
        : userData.firstName,
    lastName:
      userData.lastName && typeof userData.lastName === "string"
        ? sanitizeInput(userData.lastName)
        : userData.lastName,
    middleName:
      userData.middleName && typeof userData.middleName === "string"
        ? sanitizeInput(userData.middleName)
        : userData.middleName,
  };
};

module.exports = {
  sanitizeInput,
  sanitizeProduct,
  sanitizeUser,
};
