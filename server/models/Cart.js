const mongoose = require("mongoose");

/**
 * Cart model
 * - each user has one cart (unique userId)
 * - items: array of cart item subdocuments with product reference, qty, and price
 * - totalPrice: cached total for quick access (recalculated before save)
 */

const cartItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  productName: {
    type: String,
    required: true,
  },
  productPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1,
  },
  itemTotal: {
    type: Number,
    required: true,
    min: 0,
  },
});

const cartSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    items: [cartItemSchema],
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Recalculate item totals and cart total prior to saving
cartSchema.pre("save", function (next) {
  if (this.items && this.items.length > 0) {
    // For each item in the cart, compute its itemTotal as the product of
    // quantity and per-unit price. This ensures the itemTotal field stays
    // synchronized with the cart's current quantity and price.
    this.items.forEach((item) => {
      item.itemTotal = item.quantity * item.productPrice;
    });
    // Sum all itemTotals to compute the complete cart totalPrice. This cached
    // value is used for quick price display without recalculating on retrieval.
    this.totalPrice = this.items.reduce((sum, item) => sum + item.itemTotal, 0);
  } else {
    // Empty cart: reset totalPrice to 0
    this.totalPrice = 0;
  }
  next();
});

module.exports = mongoose.model("Cart", cartSchema);
