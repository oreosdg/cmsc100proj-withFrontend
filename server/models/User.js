const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

/**
 * User model
 * - username: optional, unique identifier used for login
 * - email: optional, unique, normalized to lowercase
 * - firstName, middleName, lastName: user names
 * - password: hashed with bcrypt before save (not selected by default)
 * - userType: 'customer' or 'admin'
 */

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      unique: true,
      sparse: true,
      trim: true, // Automatically trim whitespace
    },
    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true, // Automatically convert to lowercase
      trim: true, // Automatically trim whitespace
    },
    firstName: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
    },
    middleName: {
      type: String,
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, "Last name is required"],
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    userType: {
      type: String,
      enum: ["customer", "admin"],
      default: "customer",
    },
  },
  {
    timestamps: true,
  }
);

// Custom validation: Either username or email must be provided
// Ensure at least one of `username` or `email` is provided before validation
userSchema.pre("validate", function (next) {
  if (!this.username && !this.email) {
    this.invalidate("username", "Either username or email must be provided");
    this.invalidate("email", "Either username or email must be provided");
  }
  next();
});

// Hash the password with bcrypt when it has changed
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare a plaintext password with the hashed password stored on the user
userSchema.methods.comparePassword = async function (candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw error;
  }
};

const User = mongoose.model("User", userSchema);

module.exports = User;
