require("./setup");
const User = require("../models/User");

describe("User Model Tests", () => {
  describe("Password Hashing", () => {
    it("should hash password before saving", async () => {
      const user = new User({
        email: "hash@test.com",
        firstName: "Test",
        lastName: "User",
        password: "plainpassword",
      });

      await user.save();

      expect(user.password).not.toBe("plainpassword");
      expect(user.password).toHaveLength(60); // bcrypt hash length
    });

    it("should not rehash password if not modified", async () => {
      const user = await User.create({
        email: "nohash@test.com",
        firstName: "Test",
        lastName: "User",
        password: "password123",
      });

      const originalHash = user.password;
      user.firstName = "Updated";
      await user.save();

      expect(user.password).toBe(originalHash);
    });
  });

  describe("Password Comparison", () => {
    it("should correctly compare valid password", async () => {
      const user = await User.create({
        email: "compare@test.com",
        firstName: "Test",
        lastName: "User",
        password: "correctpassword",
      });

      const foundUser = await User.findOne({
        email: "compare@test.com",
      }).select("+password");
      const isMatch = await foundUser.comparePassword("correctpassword");

      expect(isMatch).toBe(true);
    });

    it("should reject invalid password", async () => {
      const user = await User.create({
        email: "reject@test.com",
        firstName: "Test",
        lastName: "User",
        password: "correctpassword",
      });

      const foundUser = await User.findOne({ email: "reject@test.com" }).select(
        "+password"
      );
      const isMatch = await foundUser.comparePassword("wrongpassword");

      expect(isMatch).toBe(false);
    });
  });

  describe("Username/Email Validation", () => {
    it("should require either username or email", async () => {
      const user = new User({
        firstName: "Test",
        lastName: "User",
        password: "password123",
        // No username or email
      });

      await expect(user.save()).rejects.toThrow();
    });

    it("should accept username without email", async () => {
      const user = await User.create({
        username: "testuser123",
        firstName: "Test",
        lastName: "User",
        password: "password123",
      });

      expect(user.username).toBe("testuser123");
      expect(user.email).toBeUndefined();
    });

    it("should accept email without username", async () => {
      const user = await User.create({
        email: "test@example.com",
        firstName: "Test",
        lastName: "User",
        password: "password123",
      });

      expect(user.email).toBe("test@example.com");
      expect(user.username).toBeUndefined();
    });
  });

  describe("User Type", () => {
    it("should default to customer", async () => {
      const user = await User.create({
        email: "default@test.com",
        firstName: "Test",
        lastName: "User",
        password: "password123",
      });

      expect(user.userType).toBe("customer");
    });

    it("should allow admin user type", async () => {
      const user = await User.create({
        email: "admin@test.com",
        firstName: "Admin",
        lastName: "User",
        password: "password123",
        userType: "admin",
      });

      expect(user.userType).toBe("admin");
    });
  });
});
