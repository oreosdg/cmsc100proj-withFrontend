const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Transaction = require("../models/Transaction");

/**
 * Retrieve orders for the authenticated user (optionally filtered by status)
 * @route GET /api/orders
 * @access Private
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */

const getOrders = async (req, res) => {
  try {
    const { status } = req.query;
    
    let filter = {};

    if (status !== undefined) {
      filter.orderStatus = Number(status);
    }

    // If not admin → only return their own orders
    if (req.user.userType !== "admin") {
      filter.userId = req.user._id;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message,
    });
  }
};

/**
 * Retrieve a single order by id (only if owned by the user or if user is admin)
 * @route GET /api/orders/:id
 * @access Private
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const getOrder = async (req, res) => {
  try {
    // Load the order by id
    const order = await Order.findById(req.params.id);

    // If the order doesn't exist return 404
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Authorization: allow access only if the requester is the order owner
    // or an admin user.
    if (
      order.userId.toString() !== req.user._id.toString() &&
      req.user.userType !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view this order",
      });
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching order",
      error: error.message,
    });
  }
};

/**
 * Create an order from the authenticated user's cart
 * - Verifies stock, reduces inventory, creates transaction and clears cart
 * @route POST /api/orders
 * @access Private
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const createOrder = async (req, res) => {
  try {
    const { items } = req.body;

    // Ensure items were provided
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No items provided for checkout",
      });
    }

    // Load user's cart
    const cart = await Cart.findOne({ userId: req.user._id });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const reqItem of items) {
      const product = await Product.findById(reqItem.productId);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product not found`,
        });
      }

      if (product.productQuantity < reqItem.orderQuantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.productName}`,
        });
      }

      // Build order item snapshot
      const builtItem = {
        productId: product._id,
        productName: product.productName,
        orderQuantity: reqItem.orderQuantity,
        productPrice: product.productPrice,
        itemTotal: product.productPrice * reqItem.orderQuantity,
      };

      orderItems.push(builtItem);
      totalAmount += builtItem.itemTotal;

      // Deduct inventory
      product.productQuantity -= reqItem.orderQuantity;
      await product.save();

      // Remove from cart only this item
      cart.items = cart.items.filter(
        (cItem) => cItem.productId.toString() !== reqItem.productId
      );
    }

    await cart.save();

    // Create order
    const order = await Order.create({
      userId: req.user._id,
      items: orderItems,
      orderStatus: 0,
      totalAmount,
    });

    // Create transaction record
    await Transaction.create({
      orderId: order._id,
      transactionId: order.transactionId,
      userId: req.user._id,
      amount: totalAmount,
      status: order.orderStatus,
      transactionDate: order.dateOrdered,
    });

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: order,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error creating order",
      error: error.message,
    });
  }
};

/**
 * Update order status (Admin only)
 * @route PUT /api/orders/:id
 * @access Private/Admin
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const updateOrderStatus = async (req, res) => {
  try {
    // Admin can update order status. Validate incoming status first.
    const { orderStatus } = req.body;

    if (orderStatus === undefined || ![0, 1, 2].includes(Number(orderStatus))) {
      return res.status(400).json({
        success: false,
        message:
          "Valid order status is required (0=Pending, 1=Completed, 2=Canceled)",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const oldStatus = order.orderStatus;
    const newStatus = Number(orderStatus);

    // Persist the new status on the order document
    order.orderStatus = newStatus;
    await order.save();

    // Keep transaction status in sync with the order
    await Transaction.findOneAndUpdate(
      { orderId: order._id },
      { status: order.orderStatus }
    );

    // If the admin cancels an order (status -> 2) and it wasn't already
    // canceled, restore product inventory by incrementing quantities.
    if (newStatus === 2 && oldStatus !== 2) {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { productQuantity: item.orderQuantity },
        });
      }
    }

    // Note: inventory was reduced when the order was created (pending), so
    // moving to Completed does not change inventory here.

    res.status(200).json({
      success: true,
      message: `Order status updated to ${
        newStatus === 0 ? "Pending" : newStatus === 1 ? "Completed" : "Canceled"
      }`,
      data: order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating order status",
      error: error.message,
    });
  }
};

/**
 * Cancel an order (only pending orders may be canceled by owner or admin)
 * @route DELETE /api/orders/:id
 * @access Private
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const cancelOrder = async (req, res) => {
  try {
    // Customer cancel flow: only the order owner (or an admin) may cancel
    // and only pending orders may be canceled.
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Authorization check: owner or admin
    if (
      order.userId.toString() !== req.user._id.toString() &&
      req.user.userType !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to cancel this order",
      });
    }

    // Only allow canceling when order is still pending
    if (order.orderStatus !== 0) {
      return res.status(400).json({
        success: false,
        message: "Only pending orders can be canceled",
      });
    }

    // Restore product inventory for each item in the order
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { productQuantity: item.orderQuantity },
      });
    }

    // Mark order canceled and persist
    order.orderStatus = 2;
    await order.save();

    // Update related transaction status to canceled as well
    await Transaction.findOneAndUpdate({ orderId: order._id }, { status: 2 });

    res.status(200).json({
      success: true,
      message: "Order canceled successfully",
      data: order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error canceling order",
      error: error.message,
    });
  }
};

module.exports = {
  getOrders,
  getOrder,
  createOrder,
  updateOrderStatus,
  cancelOrder,
};
