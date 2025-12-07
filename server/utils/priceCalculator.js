/**
 * Calculate the total price for a line item
 * @param {number} quantity
 * @param {number} price
 * @returns {number}
 */
const calculateItemTotal = (quantity, price) => {
  // Multiply quantity by unit price and round to 2 decimal places to avoid
  // floating-point arithmetic errors (e.g., 0.1 + 0.2 !== 0.3 in JavaScript).
  return Number((quantity * price).toFixed(2));
};

/**
 * Calculate total for a cart (uses `quantity` and `productPrice` fields)
 * @param {Array} items
 * @returns {number}
 */
const calculateCartTotal = (items) => {
  // Return 0 if the cart is empty; otherwise sum the item totals across
  // all items. Uses the cart item schema naming convention: quantity +
  // productPrice.
  if (!items || items.length === 0) return 0;
  return items.reduce((total, item) => {
    return total + calculateItemTotal(item.quantity, item.productPrice);
  }, 0);
};

/**
 * Calculate total for an order (uses `orderQuantity` and `productPrice` fields)
 * @param {Array} items
 * @returns {number}
 */
const calculateOrderTotal = (items) => {
  // Return 0 if the order is empty; otherwise sum the item totals across
  // all items. Uses the order item schema naming convention: orderQuantity +
  // productPrice. This mirrors calculateCartTotal but uses the Order item
  // field names.
  if (!items || items.length === 0) return 0;
  return items.reduce((total, item) => {
    return total + calculateItemTotal(item.orderQuantity, item.productPrice);
  }, 0);
};

/**
 * Format a number as a price string with two decimals
 * @param {number|string} price
 * @returns {string}
 */
const formatPrice = (price) => {
  // Ensure price is always displayed with exactly 2 decimal places for
  // consistency in UI and reports. For example: 99.5 → "99.50".
  return Number(price).toFixed(2);
};

module.exports = {
  calculateItemTotal,
  calculateCartTotal,
  calculateOrderTotal,
  formatPrice,
};
