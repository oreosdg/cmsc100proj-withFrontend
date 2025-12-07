const User = require("../models/User");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Transaction = require("../models/Transaction");

/**
 * Get all users (Admin)
 * @route GET /api/admin/users
 * @access Private/Admin
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");

    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching users",
      error: error.message,
    });
  }
};

/**
 * Get all orders (Admin view)
 * @route GET /api/admin/orders
 * @access Private/Admin
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const getAllOrders = async (req, res) => {
  try {
    const { status } = req.query;

    // Build a filter for orders. If `status` is provided, use it; otherwise
    // leave the filter empty to return all orders.
    let filter = {};
    if (status !== undefined) {
      filter.orderStatus = Number(status);
    }

    const orders = await Order.find(filter)
      .populate("userId", "firstName lastName email username")
      .sort({ createdAt: -1 });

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
 * Generate sales report for admin
 * @route GET /api/admin/sales
 * @access Private/Admin
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;

    let filter = {};

    // Filter by status (default to completed orders only)
    if (status !== undefined) {
      filter.orderStatus = Number(status);
    } else {
      filter.orderStatus = 1; // Only completed orders
    }

    // Filter by date range
    if (startDate || endDate) {
      filter.dateOrdered = {};
      if (startDate) {
        filter.dateOrdered.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.dateOrdered.$lte = new Date(endDate);
      }
    }

    const orders = await Order.find(filter)
      .populate("userId", "firstName lastName email username")
      .sort({ dateOrdered: -1 });

    // Calculate totals across the returned orders (sum of `totalAmount`)
    const totalSales = orders.reduce(
      (sum, order) => sum + order.totalAmount,
      0
    );
    const totalOrders = orders.length;

    // Build per-product aggregates (total quantity sold and revenue)
    // We use the product's ObjectId string as the grouping key.
    const productSales = {};
    orders.forEach((order) => {
      order.items.forEach((item) => {
        const key = item.productId.toString();
        if (!productSales[key]) {
          productSales[key] = {
            productId: item.productId,
            productName: item.productName,
            totalQuantity: 0,
            totalRevenue: 0,
          };
        }
        // Accumulate sold quantities and item-level revenue
        productSales[key].totalQuantity += item.orderQuantity;
        productSales[key].totalRevenue += item.itemTotal;
      });
    });

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalSales,
          totalOrders,
          averageOrderValue: totalOrders > 0 ? totalSales / totalOrders : 0,
        },
        orders,
        productSales: Object.values(productSales),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error generating sales report",
      error: error.message,
    });
  }
};

/**
 * Get admin dashboard statistics
 * @route GET /api/admin/stats
 * @access Private/Admin
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalProducts = await Product.countDocuments();
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ orderStatus: 0 });
    const completedOrders = await Order.countDocuments({ orderStatus: 1 });

    const revenue = await Order.aggregate([
      { $match: { orderStatus: 1 } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } },
    ]);
    const totalRevenue = revenue.length > 0 ? revenue[0].total : 0;

    // Low stock products (less than 10)
    const lowStockProducts = await Product.find({
      productQuantity: { $lt: 10 },
    });

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalProducts,
        totalOrders,
        pendingOrders,
        completedOrders,
        totalRevenue,
        lowStockProducts: lowStockProducts.length,
        lowStockItems: lowStockProducts,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching dashboard stats",
      error: error.message,
    });
  }
};

/**
 * Get all customers (Admin)
 * @route GET /api/admin/customers
 * @access Private/Admin
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const getAllCustomers = async (req, res) => {
  try {
    const customers = await User.find({ userType: "customer" }).select(
      "-password"
    ); // exclude passwords

    res.status(200).json({
      success: true,
      count: customers.length,
      data: customers,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching customers",
      error: error.message,
    });
  }
};

module.exports = {
  getAllUsers,
  getAllOrders,
  getSalesReport,
  getDashboardStats,
  getAllCustomers,
};
