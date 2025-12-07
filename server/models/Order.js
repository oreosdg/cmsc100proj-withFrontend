const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");

/**
 * Order model
 * - items: array of order item subdocuments describing product, qty, and price
 * - orderStatus: 0 = Pending, 1 = Completed, 2 = Canceled
 * - totalAmount: computed total for the order
 * - transactionId: unique transaction identifier
 */

const orderItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  productName: {
    type: String,
    required: true,
  },
  orderQuantity: {
    type: Number,
    required: true,
    min: 1,
  },
  productPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  itemTotal: {
    type: Number,
    required: true,
    min: 0,
  },
});

const orderSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      unique: true,
      default: () => `TXN-${uuidv4().slice(0, 8).toUpperCase()}`,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: [orderItemSchema],
    orderStatus: {
      type: Number,
      enum: [0, 1, 2],
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    dateOrdered: {
      type: Date,
      default: Date.now,
    },
    timeOrdered: {
      type: String,
      default: () => new Date().toTimeString().split(" ")[0],
    },
  },
  {
    timestamps: true,
  }
);

// Calculate item totals and overall total before saving the order
orderSchema.pre("save", function (next) {
  if (this.items && this.items.length > 0) {
    // Compute itemTotal for each order line item (orderQuantity × productPrice).
    // This is a snapshot of the unit price at order-time and helps track
    // pricing changes that may occur after the order is placed.
    this.items.forEach((item) => {
      item.itemTotal = item.orderQuantity * item.productPrice;
    });
    // Sum all itemTotals to calculate the complete order totalAmount.
    // This represents the total revenue from this order and is used for
    // billing, reporting, and order summary displays.
    this.totalAmount = this.items.reduce(
      (sum, item) => sum + item.itemTotal,
      0
    );
  }
  next();
});

orderSchema.index({ userId: 1, orderStatus: 1 });

module.exports = mongoose.model("Order", orderSchema);
