const safeTrim = require("../utils/safeTrim");

/**
 * Validate registration payload: trims inputs and ensures required fields.
 * Responds with 400 and a list of errors if validation fails.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const validateRegistration = (req, res, next) => {
  let { username, email, firstName, lastName, password } = req.body;

  // Safe trimming inputs to remove leading/trailing whitespace
  username = safeTrim(username);
  email = safeTrim(email);
  firstName = safeTrim(firstName);
  lastName = safeTrim(lastName);

  // Update req.body with trimmed values so downstream handlers receive clean data
  req.body.username = username;
  req.body.email = email;
  req.body.firstName = firstName;
  req.body.lastName = lastName;

  const errors = [];

  // Require either username or email (both optional independently but one required)
  if (!username && !email) {
    errors.push("Either username or email must be provided");
  }

  // Validate username if provided: must be a string of at least 3 characters
  if (username) {
    if (typeof username !== "string") errors.push("Username must be a string");
    else if (username.length < 3)
      errors.push("Username must be at least 3 characters");
  }

  // Validate email if provided: must be a string matching email format
  if (email) {
    if (typeof email !== "string") errors.push("Email must be a string");
    else {
      // RFC 5322 compliant (simplified) email regex pattern
      const emailRegex =
        /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
      if (!emailRegex.test(email)) errors.push("Invalid email format");
      // Additional checks for malformed emails (consecutive dots, leading/trailing dots)
      if (email.includes("..") || email.startsWith(".") || email.endsWith("."))
        errors.push("Invalid email format");
      // Email should not contain whitespace
      if (/\s/.test(email)) errors.push("Invalid email format");
    }
  }

  // Validate required name fields: must be non-empty strings
  if (!firstName || typeof firstName !== "string" || firstName.length === 0)
    errors.push("First name is required");
  if (!lastName || typeof lastName !== "string" || lastName.length === 0)
    errors.push("Last name is required");
  
  // Validate password: must be a string of at least 6 characters
  if (!password || typeof password !== "string" || password.length < 6)
    errors.push("Password must be at least 6 characters");

  // If validation failed, return all errors; otherwise proceed to the next middleware
  if (errors.length > 0) {
    return res
      .status(400)
      .json({ success: false, message: "Validation failed", errors });
  }
  next();
};

/**
 * Validate login payload (username or email + password required).
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const validateLogin = (req, res, next) => {
  let { username, email, password } = req.body;

  // Trim whitespace from login credentials
  username = safeTrim(username);
  email = safeTrim(email);

  // Update req.body with trimmed values for downstream handlers
  req.body.username = username;
  req.body.email = email;

  const errors = [];

  // Reject requests with object-typed credentials (e.g. nested JSON payloads)
  // which could indicate injection attempts
  if (
    typeof username === "object" ||
    typeof email === "object" ||
    typeof password === "object"
  ) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid input format" });
  }

  // Require either username or email + password (user must provide at least one credential type)
  if (!username && !email) errors.push("Username or email is required");
  if (!password) errors.push("Password is required");

  // Return all validation errors if any were found
  if (errors.length > 0)
    return res
      .status(400)
      .json({ success: false, message: "Validation failed", errors });
  next();
};

/**
 * Validate product payload for create/update operations. Ensures types and
 * required fields (for POST) are present and well-formed.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const validateProduct = (req, res, next) => {
  const {
    productName,
    productDescription,
    productType,
    productPrice,
    productQuantity,
  } = req.body;
  const errors = [];

  // Validate productName if provided: must be non-empty string without malicious content
  if (productName !== undefined) {
    if (typeof productName !== "string")
      errors.push("Product name must be a string");
    else if (productName.trim().length === 0)
      errors.push("Product name cannot be empty");
    else if (/<script|javascript:|onerror=/i.test(productName))
      errors.push("Product name contains invalid characters");
  }

  // Validate productDescription if provided: must be non-empty string
  if (productDescription !== undefined) {
    if (typeof productDescription !== "string")
      errors.push("Product description must be a string");
    else if (productDescription.trim().length === 0)
      errors.push("Product description cannot be empty");
    else if (/<script|javascript:/i.test(productDescription))
      errors.push("Product description contains invalid characters");
  }

  // Validate productType if provided: must be numeric and in allowed enum (1, 2)
  if (productType !== undefined) {
    const typeNum = Number(productType);
    if (isNaN(typeNum) || ![1, 2].includes(typeNum))
      errors.push("Product type must be 1 (Crops) or 2 (Poultry)");
  }

  // Validate productPrice if provided: must be a positive number
  if (productPrice !== undefined) {
    const priceNum = Number(productPrice);
    if (isNaN(priceNum) || priceNum <= 0)
      errors.push("Product price must be greater than 0");
  }

  // Validate productQuantity if provided: must be a non-negative number
  if (productQuantity !== undefined) {
    const qtyNum = Number(productQuantity);
    if (isNaN(qtyNum) || qtyNum < 0)
      errors.push("Product quantity cannot be negative");
  }

  // For POST requests (creation), enforce all fields as required
  if (req.method === "POST") {
    if (
      !productName ||
      typeof productName !== "string" ||
      productName.trim().length === 0
    )
      errors.push("Product name is required");
    if (
      !productDescription ||
      typeof productDescription !== "string" ||
      productDescription.trim().length === 0
    )
      errors.push("Product description is required");
    if (productType === undefined || productType === null)
      errors.push("Product type is required (1 or 2)");
    if (productPrice === undefined || productPrice === null)
      errors.push("Product price is required");
    if (productQuantity === undefined || productQuantity === null)
      errors.push("Product quantity is required");
  }

  // Return all validation errors if any were found
  if (errors.length > 0)
    return res
      .status(400)
      .json({ success: false, message: "Validation failed", errors });
  next();
};

module.exports = { validateRegistration, validateLogin, validateProduct };
