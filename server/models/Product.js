const mongoose = require("mongoose");

/**
 * Product model
 * - productName: string, required
 * - productDescription: string
 * - productType: numeric enum (1 = Crops, 2 = Poultry)
 * - productPrice: number (min > 0)
 * - productQuantity: number (non-negative inventory)
 */

const productSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    productDescription: {
      type: String,
      required: [true, "Product description is required"],
    },
    productType: {
      type: Number,
      required: [true, "Product type is required"],
      enum: [1, 2], // 1 = Crops, 2 = Poultry
    },
    productPrice: {
      type: Number,
      required: [true, "Product price is required"],
      min: [0.01, "Price must be greater than 0"],
    },
    productQuantity: {
      type: Number,
      required: [true, "Product quantity is required"],
      min: [0, "Quantity cannot be negative"],
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Index to speed up common product queries by type and price
productSchema.index({ productType: 1, productPrice: 1 });

module.exports = mongoose.model("Product", productSchema);
