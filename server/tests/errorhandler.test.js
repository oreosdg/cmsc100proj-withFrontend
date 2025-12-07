require("./setup");
const request = require("supertest");
const app = require("../server");

describe("Error Handler Tests", () => {
  let adminToken;
  let productId;

  beforeEach(async () => {
    const adminRes = await request(app)
      .post("/api/auth/register")
      .send({
        email: `admin${Date.now()}@error.com`,
        firstName: "Admin",
        lastName: "Test",
        password: "admin123",
        userType: "admin",
      });
    adminToken = adminRes.body.data.token;

    const productRes = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        productName: "Test Product",
        productDescription: "Test",
        productType: 1,
        productPrice: 100,
        productQuantity: 50,
      });
    productId = productRes.body.data._id;
  });

  describe("Mongoose Validation Errors", () => {
    it("should handle missing required fields", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          // Missing all required fields
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
    });

    it("should handle invalid field types", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Test",
          productDescription: "Test",
          productType: "invalid", // Should be number
          productPrice: "invalid", // Should be number
          productQuantity: "invalid", // Should be number
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe("Mongoose Duplicate Key Errors", () => {
    it("should handle duplicate email registration", async () => {
      const userData = {
        email: "duplicate@test.com",
        firstName: "Test",
        lastName: "User",
        password: "password123",
      };

      // First registration
      await request(app).post("/api/auth/register").send(userData);

      // Second registration with same email
      const response = await request(app)
        .post("/api/auth/register")
        .send(userData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("already exists");
    });

    it("should handle duplicate username registration", async () => {
      const userData = {
        username: "duplicate_user",
        firstName: "Test",
        lastName: "User",
        password: "password123",
      };

      // First registration
      await request(app).post("/api/auth/register").send(userData);

      // Second registration with same username
      const response = await request(app)
        .post("/api/auth/register")
        .send(userData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe("Mongoose Cast Errors", () => {
    it("should handle invalid ObjectId format", async () => {
      const response = await request(app)
        .get("/api/products/not-a-valid-objectid")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Invalid ID");
    });

    it("should handle invalid ObjectId in delete", async () => {
      const response = await request(app)
        .delete("/api/products/invalid-id-123")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe("JWT Errors", () => {
    it("should handle malformed JWT token", async () => {
      const response = await request(app)
        .get("/api/cart")
        .set("Authorization", "Bearer malformed.token.here");

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
    });

    it("should handle expired token format", async () => {
      const response = await request(app)
        .get("/api/orders")
        .set(
          "Authorization",
          "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid"
        );

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe("Generic Server Errors", () => {
    it("should handle 404 for non-existent routes", async () => {
      const response = await request(app).get("/api/nonexistent/route");

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Route not found");
    });

    it("should not expose stack traces in production", async () => {
      const response = await request(app).get("/api/products/invalid-id");

      expect(response.body.stack).toBeUndefined();
    });
  });

  describe("Query Parameter Errors", () => {
    it("should handle invalid type parameter", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ type: "invalid-type" });

      // Should handle gracefully
      expect([200, 400]).toContain(response.status);
    });

    it("should handle invalid sort parameters", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ sortBy: "nonexistent", order: "invalid" });

      expect(response.status).toBe(200); // Should not crash
    });
  });

  describe("Error Handler - Unit Tests (Extra Branches)", () => {
    const mockRes = () => {
      const res = {};
      res.status = jest.fn().mockReturnValue(res);
      res.json = jest.fn().mockReturnValue(res);
      return res;
    };

    afterEach(() => {
      jest.clearAllMocks();
    });

    it("handles TokenExpiredError", () => {
      const err = new Error("jwt expired");
      err.name = "TokenExpiredError";
      const res = mockRes();
      const errorHandler = require("../middleware/errorHandler");
      errorHandler(err, {}, res, () => {});
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: false, message: "Token expired" })
      );
    });

    it("handles duplicate key error", () => {
      const err = new Error("dup");
      err.code = 11000;
      err.keyPattern = { email: 1 };
      const res = mockRes();
      const errorHandler = require("../middleware/errorHandler");
      errorHandler(err, {}, res, () => {});
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: false, message: "email already exists" })
      );
    });

    it("default error with custom statusCode", () => {
      const err = new Error("Custom message");
      err.statusCode = 418;
      const res = mockRes();
      const errorHandler = require("../middleware/errorHandler");
      errorHandler(err, {}, res, () => {});
      expect(res.status).toHaveBeenCalledWith(418);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: false, message: "Custom message" })
      );
    });
  });
});
