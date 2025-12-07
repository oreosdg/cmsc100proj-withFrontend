const mongoose = require("mongoose");

/**
 * Transaction model
 * - Links an order to a transaction record
 * - status: numeric (0/1/2) corresponding to order states; (0 = pending, 1 = cancelled, 2 = confirmed)
 */
const transactionSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    transactionId: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: Number,
      enum: [0, 1, 2],
      required: true,
    },
    transactionDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

transactionSchema.index({ status: 1, transactionDate: 1 });

module.exports = mongoose.model("Transaction", transactionSchema);
