require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const connectDB = require("../config/db");

const createAdminUser = async () => {
  try {
    // Connect to database
    await connectDB();

    // Check if admin already exists
    const existingAdmin = await User.findOne({
      email: "admin@da.gov.ph",
      userType: "admin",
    });

    if (existingAdmin) {
      console.log("❌ Admin user already exists");
      process.exit(0);
    }

    // Create admin user
    const adminUser = await User.create({
      firstName: "Department",
      middleName: "of",
      lastName: "Agriculture",
      email: "admin@da.gov.ph",
      username: "da_admin",
      password: "DAAdmin2025!", // Change this in production
      userType: "admin",
    });

    console.log("✅ Admin user created successfully!");
    console.log("📧 Email:", adminUser.email);
    console.log("👤 Username:", adminUser.username);
    console.log("🔑 Password: DAAdmin2025!");
    console.log(
      "\n⚠️  IMPORTANT: Change the admin password after first login!"
    );

    process.exit(0);
  } catch (error) {
    console.error("❌ Error creating admin user:", error.message);
    process.exit(1);
  }
};

// Run the seeder
createAdminUser();
