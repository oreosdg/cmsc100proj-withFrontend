const express = require("express");
const router = express.Router();
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");
const { protect } = require("../middleware/auth");
const { adminOnly } = require("../middleware/adminAuth");
const { validateProduct } = require("../middleware/validation");

/**
 * Product routes
 * - Public: GET list or single product
 * - Admin: create, update, delete products (protected)
 */
// Public routes
router.get("/", getProducts);
router.get("/:id", getProduct);

// Admin routes
router.post("/", protect, adminOnly, validateProduct, createProduct);
router.put("/:id", protect, adminOnly, validateProduct, updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);

module.exports = router;
