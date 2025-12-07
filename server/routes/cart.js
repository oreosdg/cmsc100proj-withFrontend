const express = require("express");
const router = express.Router();
const {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} = require("../controllers/cartController");
const { protect } = require("../middleware/auth");

/**
 * Cart routes (authenticated users)
 * - GET / -> retrieve current user's cart
 * - POST / -> add item to cart
 * - PUT /:productId -> update item quantity
 * - DELETE /:productId -> remove item
 * - DELETE / -> clear cart
 */
router.get("/", protect, getCart);
router.post("/", protect, addToCart);
router.put("/:productId", protect, updateCartItem);
router.delete("/:productId", protect, removeFromCart);
router.delete("/", protect, clearCart);

module.exports = router;
