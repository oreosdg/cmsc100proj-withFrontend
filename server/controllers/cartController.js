const Cart = require("../models/Cart");
const Product = require("../models/Product");

/**
 * Retrieve the authenticated user's cart. Creates an empty cart if none exists.
 * @route GET /api/cart
 * @access Private
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const getCart = async (req, res) => {
  try {
    // Look up the user's cart and populate product references so the
    // response includes basic product details without additional requests.
    let cart = await Cart.findOne({ userId: req.user._id }).populate(
      "items.productId"
    );

    if (!cart) {
      // If the user has no cart yet, create an empty one. This simplifies
      // client code because endpoints can always assume a cart exists.
      cart = await Cart.create({
        userId: req.user._id,
        items: [],
        totalPrice: 0,
      });
    }

    res.status(200).json({
      success: true,
      data: cart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching cart",
      error: error.message,
    });
  }
};

/**
 * Add an item to the authenticated user's cart
 * @route POST /api/cart
 * @access Private
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const addToCart = async (req, res) => {
  try {
    // Validate request body: expect a `productId` and a positive `quantity`.
    const { productId, quantity } = req.body;

    if (!productId || !quantity || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Product ID and valid quantity are required",
      });
    }

    // Verify the product exists and that there is enough inventory to add
    // the requested quantity to the cart.
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (product.productQuantity < quantity) {
      return res.status(400).json({
        success: false,
        message: "Insufficient product quantity",
      });
    }

    // Get or create cart
    let cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) {
      cart = new Cart({
        userId: req.user._id,
        items: [],
        totalPrice: 0,
      });
    }

    // Determine whether the product is already present in the cart. If so,
    // we'll update the quantity for that entry instead of pushing a new one.
    const existingItemIndex = cart.items.findIndex(
      (item) => item.productId.toString() === productId
    );

    if (existingItemIndex > -1) {
      // Increment the existing item's quantity and guard against exceeding
      // available stock (inventory may have changed since the item was added).
      cart.items[existingItemIndex].quantity += Number(quantity);

      if (cart.items[existingItemIndex].quantity > product.productQuantity) {
        return res.status(400).json({
          success: false,
          message: "Quantity exceeds available stock",
        });
      }
    } else {
      // Add new item. We include an itemTotal snapshot here but the Cart
      // model also recalculates `itemTotal` and `totalPrice` in a
      // `pre('save')` hook so explicit totals are defensive rather than
      // required.
      cart.items.push({
        productId: product._id,
        productName: product.productName,
        productPrice: product.productPrice,
        quantity: Number(quantity),
        itemTotal: product.productPrice * Number(quantity),
      });
    }

    // Persist the cart. The Cart model's pre-save hook will recompute
    // per-item totals and the overall `totalPrice` before the document is
    // saved, ensuring calculated fields remain consistent.
    await cart.save();

    res.status(200).json({
      success: true,
      message: "Item added to cart",
      data: cart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error adding item to cart",
      error: error.message,
    });
  }
};

/**
 * Update quantity for an item in the cart
 * @route PUT /api/cart/:productId
 * @access Private
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const updateCartItem = async (req, res) => {
  try {
    // Product identifier is passed as a URL parameter; desired quantity comes
    // from the request body.
    const { productId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid quantity is required",
      });
    }

    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    const itemIndex = cart.items.findIndex(
      (item) => item.productId.toString() === productId
    );

    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Item not found in cart",
      });
    }

    // Verify product still exists and ensure requested quantity is available
    // before applying the update (inventory may have changed since item
    // was originally added).
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (product.productQuantity < quantity) {
      return res.status(400).json({
        success: false,
        message: "Insufficient product quantity",
      });
    }

    // Update quantity; the Cart model's pre-save hook recalculates the
    // `itemTotal` for this item and the aggregate `totalPrice` when we
    // save the document below.
    cart.items[itemIndex].quantity = Number(quantity);
    await cart.save();

    res.status(200).json({
      success: true,
      message: "Cart item updated",
      data: cart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating cart item",
      error: error.message,
    });
  }
};

/**
 * Remove an item from the cart
 * @route DELETE /api/cart/:productId
 * @access Private
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const removeFromCart = async (req, res) => {
  try {
    const { productId } = req.params;

    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    // Remove the item from the items array. The model will recompute the
    // cart `totalPrice` when saved so we don't need to manually subtract
    // the removed item's value here.
    cart.items = cart.items.filter(
      (item) => item.productId.toString() !== productId
    );

    await cart.save();

    res.status(200).json({
      success: true,
      message: "Item removed from cart",
      data: cart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error removing item from cart",
      error: error.message,
    });
  }
};

/**
 * Clear all items from the authenticated user's cart
 * @route DELETE /api/cart
 * @access Private
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 */
const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    // Clearing the cart resets items and totalPrice. The model hook will
    // keep the `totalPrice` consistent; we explicitly set it to `0` for
    // clarity and then persist.
    cart.items = [];
    cart.totalPrice = 0;
    await cart.save();

    res.status(200).json({
      success: true,
      message: "Cart cleared",
      data: cart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error clearing cart",
      error: error.message,
    });
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
};
