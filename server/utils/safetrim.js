/**
 * Safely trim a string value, handling non-string inputs gracefully.
 * @param {any} val - Input value
 * @returns {string|any} Trimmed string if input was string, else original value
 */
function safeTrim(val) {
  // Check if the input is a string before attempting to trim it. If it is,
  // remove leading and trailing whitespace. If it is not, return it unchanged
  // (e.g., null, undefined, number, object). This prevents TypeError exceptions
  // when the function receives non-string values.
  return typeof val === "string" ? val.trim() : val;
}

module.exports = safeTrim;
