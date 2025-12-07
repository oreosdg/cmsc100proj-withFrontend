const Product = require("../models/Product");
const { sanitizeProduct } = require("../utils/sanitize");

/**
 * Get all products with optional sorting and filtering
 * @route GET /api/products
 * @access Public
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {Promise<void>}
 */
const getProducts = async (req, res, next) => {
  try {
    const { sortBy, order, type } = req.query;

    // Build query filter based on optional query params.
    // - `type` is expected to be a numeric enum (e.g. 0=Food, 1=Beverage)
    //   provided by the client. When present we convert it to Number and
    //   restrict the result set to that productType. When absent all
    //   product types are returned.
    let filter = {};
    if (type) {
      filter.productType = Number(type);
    }

    // Build sort object for MongoDB. The API supports sorting by a few
    // well-known fields. `order` accepts "asc" or "desc" (defaults to
    // ascending). Using a dedicated sort object avoids injecting raw
    // strings into the query and keeps the API resilient to malformed
    // params.
    let sort = {};
    if (sortBy) {
      const sortOrder = order === "desc" ? -1 : 1;

      if (sortBy === "name") {
        sort.productName = sortOrder;
      } else if (sortBy === "price") {
        sort.productPrice = sortOrder;
      } else if (sortBy === "quantity") {
        sort.productQuantity = sortOrder;
      } else if (sortBy === "type") {
        sort.productType = sortOrder;
      }
    } else {
      // Fallback behavior: sort by creation date descending so the most
      // recently added products appear first.
      sort.createdAt = -1; // Default: newest first
    }

    const products = await Product.find(filter).sort(sort);

    res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get a single product by id
 * @route GET /api/products/:id
 * @access Public
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {Promise<void>}
 */
const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new product (Admin only)
 * @route POST /api/products
 * @access Private/Admin
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {Promise<void>}
 */
const createProduct = async (req, res, next) => {
  try {
    // Sanitize input to remove any potentially unsafe markup and to ensure
    // strings are trimmed/escaped from unexpected content. Note: detailed
    // validation (required fields, proper types, ranges) should be run by
    // a dedicated middleware (`validateProduct`) before this handler runs.
    // Here we assume the payload is valid and only perform sanitization
    // to protect the database from malicious content.
    const sanitizedData = sanitizeProduct(req.body);

    const {
      productName,
      productDescription,
      productType,
      productPrice,
      productQuantity,
    } = sanitizedData;

    const product = await Product.create({
      productName,
      productDescription,
      productType,
      productPrice,
      productQuantity,
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing product (Admin only)
 * @route PUT /api/products/:id
 * @access Private/Admin
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {Promise<void>}
 */
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Sanitize update payload and selectively apply fields when they are
    // provided (allow partial updates). This lets clients PATCH a single
    // field without affecting others — for example, updating only the
    // `productPrice` will leave the `productQuantity` untouched.
    const sanitizedData = sanitizeProduct(req.body);
    const {
      productName,
      productDescription,
      productType,
      productPrice,
      productQuantity,
    } = sanitizedData;

    // Apply updates only for fields that were supplied in the request.
    // Using strict undefined checks ensures that falsy values like `0` are
    // still treated as deliberate updates.
    if (productName !== undefined) product.productName = productName;
    if (productDescription !== undefined)
      product.productDescription = productDescription;
    if (productType !== undefined) product.productType = productType;
    if (productPrice !== undefined) product.productPrice = productPrice;
    if (productQuantity !== undefined)
      product.productQuantity = productQuantity;

    await product.save();

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a product by id (Admin only)
 * @route DELETE /api/products/:id
 * @access Private/Admin
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {Promise<void>}
 */
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Delete the product document. This will remove the record from the
    // database; related systems (carts, orders) should be resilient to a
    // missing product 
    await product.deleteOne();

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
};
