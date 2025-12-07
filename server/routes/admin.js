const express = require("express");
const router = express.Router();
const {
  getAllUsers,
  getAllOrders,
  getSalesReport,
  getDashboardStats,
  getAllCustomers,
} = require("../controllers/adminController");
const { protect } = require("../middleware/auth");
const { adminOnly } = require("../middleware/adminAuth");

/**
 * Admin routes (protected):
 * - GET /users -> list all users
 * - GET /orders -> list all orders
 * - GET /sales -> generate sales report
 * - GET /stats -> dashboard statistics
 *
 * All routes are protected and require admin privileges.
 */
// All admin routes require authentication and admin privileges
router.use(protect);
router.use(adminOnly);

router.get("/users", getAllUsers);
router.get("/orders", getAllOrders);
router.get("/sales", getSalesReport);
router.get("/stats", getDashboardStats);
router.get("/customers", getAllCustomers);

module.exports = router;
