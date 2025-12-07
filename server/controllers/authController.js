const User = require("../models/User");
const Cart = require("../models/Cart");
const { generateToken, setCookieToken, clearCookieToken } = require("../utils/helpers");
const { sanitizeUser } = require("../utils/sanitize");
const safeTrim = require("../utils/safeTrim");

/**
 * Register a new user
 */
const register = async (req, res) => {
  try {
    const sanitizedData = sanitizeUser(req.body);
    let { username, email, firstName, middleName, lastName, password, userType } = sanitizedData;

    username = safeTrim(username);
    email = safeTrim(email)?.toLowerCase();

    // Check uniqueness
    if (username && await User.findOne({ username })) {
      return res.status(400).json({ success: false, message: "Username already exists" });
    }
    if (email && await User.findOne({ email })) {
      return res.status(400).json({ success: false, message: "Email already exists" });
    }

    const user = await User.create({
      username,
      email,
      firstName,
      middleName,
      lastName,
      password,
      userType: userType || "customer",
    });

    // Create a cart for the user
    await Cart.create({ userId: user._id, items: [], totalPrice: 0 });

    const token = generateToken(user._id);
    setCookieToken(res, token);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        middleName: user.middleName,
        lastName: user.lastName,
        userType: user.userType,
      },
      token
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error registering user", error: error.message });
  }
};

/**
 * Login user
 */
const login = async (req, res) => {
  try {
    let { username, email, password } = req.body;
    username = safeTrim(username);
    email = safeTrim(email)?.toLowerCase();

    let user;
    if (username) user = await User.findOne({ username }).select("+password");
    else if (email) user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const token = generateToken(user._id);
    setCookieToken(res, token);

    res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        middleName: user.middleName,
        lastName: user.lastName,
        userType: user.userType,
      },
      token
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error logging in", error: error.message });
  }
};

/**
 * Logout user
 */
const logout = async (req, res) => {
  try {
    clearCookieToken(res);
    res.status(200).json({ success: true, message: "Logout successful" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error logging out", error: error.message });
  }
};

/**
 * Get current user
 */
const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        middleName: user.middleName,
        lastName: user.lastName,
        userType: user.userType,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching user", error: error.message });
  }
};

/**
 * Update current user's profile
 */
const updateUserProfile = async (req, res) => {
  try {
    const { username, email, firstName, middleName, lastName } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { username, email, firstName, middleName, lastName },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        middleName: user.middleName,
        lastName: user.lastName,
        userType: user.userType,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error updating profile", error: error.message });
  }
};

module.exports = {
  register,
  login,
  logout,
  getCurrentUser,
  updateUserProfile,
};