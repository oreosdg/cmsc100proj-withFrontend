const express = require("express");
const router = express.Router();
const {
  getOrders,
  getOrder,
  createOrder,
  updateOrderStatus,
  cancelOrder,
} = require("../controllers/orderController");
const { protect } = require("../middleware/auth");
const { adminOnly } = require("../middleware/adminAuth");

/**
 * Order routes
 * - GET / -> list user's orders (auth)
 * - GET /:id -> get specific order (auth)
 * - POST / -> create order from cart (auth)
 * - PUT /:id -> update status (admin only)
 * - DELETE /:id -> cancel order (auth, owner or admin)
 */
router.get("/", protect, getOrders);
router.get("/:id", protect, getOrder);
router.post("/", protect, createOrder);
router.put("/:id", protect, adminOnly, updateOrderStatus);
router.delete("/:id", protect, cancelOrder);

module.exports = router;
