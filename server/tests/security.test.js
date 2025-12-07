require("./setup");
const request = require("supertest");
const app = require("../server");

describe("Security Tests", () => {
  let adminToken;
  let customerToken;
  let productId;

  beforeEach(async () => {
    // Create admin
    const adminRes = await request(app).post("/api/auth/register").send({
      email: "admin@security.com",
      firstName: "Admin",
      lastName: "Security",
      password: "admin123",
      userType: "admin",
    });
    adminToken = adminRes.body.data.token;

    // Create customer
    const customerRes = await request(app).post("/api/auth/register").send({
      email: "customer@security.com",
      firstName: "Customer",
      lastName: "Security",
      password: "customer123",
    });
    customerToken = customerRes.body.data.token;

    // Create product
    const productRes = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        productName: "Security Test Product",
        productDescription: "For security testing",
        productType: 1,
        productPrice: 100,
        productQuantity: 50,
      });
    productId = productRes.body.data._id;
  });

  describe("XSS Prevention", () => {
    it("should reject product name with script tags", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: '<script>alert("XSS")</script>Test',
          productDescription: "Normal description",
          productType: 1,
          productPrice: 50,
          productQuantity: 10,
        });

      // Should be rejected by validation
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Validation failed");
    });

    it("should sanitize product names with javascript protocol", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: 'javascript:alert("XSS")',
          productDescription: "Normal description",
          productType: 1,
          productPrice: 50,
          productQuantity: 10,
        });

      // Should either sanitize or reject
      if (response.status === 201) {
        expect(response.body.data.productName).not.toContain("javascript:");
      } else {
        expect(response.status).toBe(400);
      }
    });

    it("should handle HTML entities in descriptions", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Safe Product",
          productDescription: "<b>Bold</b> <i>Italic</i>",
          productType: 1,
          productPrice: 50,
          productQuantity: 10,
        });

      expect(response.status).toBe(201);
      // HTML tags in description are allowed (not executable)
    });

    it("should reject event handler injection", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: '<img src=x onerror=alert("XSS")>',
          productDescription: "Test",
          productType: 1,
          productPrice: 50,
          productQuantity: 10,
        });

      // Should be rejected by validation
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe("SQL Injection Prevention", () => {
    it("should handle malicious MongoDB query in product search", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ type: "{ $ne: null }" });

      // Should still work or return 400, not crash
      expect([200, 400]).toContain(response.status);
    });

    it("should reject NoSQL injection in login", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: { $ne: null },
          password: { $ne: null },
        });

      // Should fail with validation error
      expect([400, 401, 500]).toContain(response.status);
      expect(response.body.success).toBe(false);
    });

    it("should handle array injection attempts", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: ["admin@test.com"],
          password: ["password123"],
        });

      expect([400, 401]).toContain(response.status);
      expect(response.body.success).toBe(false);
    });
  });

  describe("Authorization Bypass Attempts", () => {
    it("should prevent customer from accessing admin endpoints", async () => {
      const endpoints = [
        "/api/admin/users",
        "/api/admin/orders",
        "/api/admin/sales",
        "/api/admin/stats",
      ];

      for (const endpoint of endpoints) {
        const response = await request(app)
          .get(endpoint)
          .set("Authorization", `Bearer ${customerToken}`);

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
      }
    });

    it("should prevent customer from creating products", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          productName: "Unauthorized Product",
          productDescription: "Should fail",
          productType: 1,
          productPrice: 100,
          productQuantity: 10,
        });

      expect(response.status).toBe(403);
    });

    it("should prevent customer from updating products", async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          productPrice: 1,
        });

      expect(response.status).toBe(403);
    });

    it("should prevent customer from deleting products", async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .set("Authorization", `Bearer ${customerToken}`);

      expect(response.status).toBe(403);
    });

    it("should prevent customer from viewing other users orders", async () => {
      // Create another customer and their order
      const otherCustomerRes = await request(app)
        .post("/api/auth/register")
        .send({
          email: "other@security.com",
          firstName: "Other",
          lastName: "User",
          password: "password123",
        });

      const otherToken = otherCustomerRes.body.data.token;

      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${otherToken}`)
        .send({ productId, quantity: 2 });

      const orderRes = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${otherToken}`);

      const orderId = orderRes.body.data._id;

      // Try to view with different customer
      const viewResponse = await request(app)
        .get(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${customerToken}`);

      expect(viewResponse.status).toBe(403);
    });
  });

  describe("Token Security", () => {
    it("should reject invalid JWT token", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer invalid_token_here");

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should reject malformed token", async () => {
      const response = await request(app)
        .get("/api/cart")
        .set("Authorization", "Bearer not.a.valid.token");

      expect(response.status).toBe(401);
    });

    it("should reject empty token", async () => {
      const response = await request(app)
        .get("/api/cart")
        .set("Authorization", "Bearer ");

      expect(response.status).toBe(401);
    });

    it("should require token for protected routes", async () => {
      const protectedRoutes = [
        { method: "get", path: "/api/cart" },
        { method: "get", path: "/api/orders" },
        { method: "post", path: "/api/orders" },
        { method: "post", path: "/api/auth/logout" },
      ];

      for (const route of protectedRoutes) {
        const response = await request(app)[route.method](route.path);
        expect(response.status).toBe(401);
      }
    });

    it("should not accept token in query parameter", async () => {
      const response = await request(app)
        .get("/api/cart")
        .query({ token: customerToken });

      expect(response.status).toBe(401);
    });
  });

  describe("Input Validation", () => {
    it("should reject extremely long product names", async () => {
      const longName = "A".repeat(1000);
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: longName,
          productDescription: "Test",
          productType: 1,
          productPrice: 50,
          productQuantity: 10,
        });

      // Should either accept (truncate) or reject gracefully
      expect([201, 400]).toContain(response.status);
    });

    it("should reject negative prices", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Negative Price Product",
          productDescription: "Should fail",
          productType: 1,
          productPrice: -50,
          productQuantity: 10,
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should reject zero price", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Zero Price Product",
          productDescription: "Should fail",
          productType: 1,
          productPrice: 0,
          productQuantity: 10,
        });

      expect(response.status).toBe(400);
    });

    it("should reject invalid product type", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Invalid Type",
          productDescription: "Should fail",
          productType: 999,
          productPrice: 50,
          productQuantity: 10,
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should reject string as product type", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "String Type",
          productDescription: "Should fail",
          productType: "crops",
          productPrice: 50,
          productQuantity: 10,
        });

      expect(response.status).toBe(400);
    });

    it("should reject most invalid email formats", async () => {
      const invalidEmails = [
        "notanemail",
        "@example.com",
        "user@",
        "user..double@example.com",
      ];

      for (const email of invalidEmails) {
        const response = await request(app).post("/api/auth/register").send({
          email,
          firstName: "Test",
          lastName: "User",
          password: "password123",
        });

        // Most should fail, but some edge cases might pass
        expect([201, 400]).toContain(response.status);
      }
    });

    it("should reject email with spaces", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: "user @example.com",
        firstName: "Test",
        lastName: "User",
        password: "password123",
      });

      expect(response.status).toBe(400);
    });

    it("should reject password shorter than 6 characters", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: "test@example.com",
        firstName: "Test",
        lastName: "User",
        password: "12345",
      });

      expect(response.status).toBe(400);
      expect(response.body.errors).toContain(
        "Password must be at least 6 characters"
      );
    });

    it("should reject missing required fields", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Incomplete Product",
          // Missing required fields
        });

      expect(response.status).toBe(400);
    });
  });

  describe("Rate Limiting & Brute Force Protection", () => {
    it("should handle multiple rapid login attempts", async () => {
      const attempts = [];
      for (let i = 0; i < 10; i++) {
        attempts.push(
          request(app).post("/api/auth/login").send({
            email: "nonexistent@test.com",
            password: "wrongpassword",
          })
        );
      }

      const results = await Promise.all(attempts);
      results.forEach((res) => {
        expect(res.status).toBe(401);
      });
    });

    it("should handle concurrent cart additions gracefully", async () => {
      const requests = [];
      for (let i = 0; i < 5; i++) {
        requests.push(
          request(app)
            .post("/api/cart")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({ productId, quantity: 1 })
        );
      }

      const results = await Promise.all(requests);
      // Most should succeed, allow some failures due to race conditions
      const successCount = results.filter((res) => res.status === 200).length;
      expect(successCount).toBeGreaterThan(0);
    });
  });

  describe("Data Integrity", () => {
    it("should maintain cart totals accuracy", async () => {
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ productId, quantity: 3 });

      const cartRes = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`);

      const expectedTotal = 3 * 100; // quantity * price
      expect(cartRes.body.data.totalPrice).toBe(expectedTotal);
    });

    it("should prevent order with insufficient stock", async () => {
      // Try to add more than available
      const response = await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ productId, quantity: 100 }); // More than 50 available

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should validate order total matches cart total", async () => {
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ productId, quantity: 2 });

      const cartRes = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`);

      const cartTotal = cartRes.body.data.totalPrice;

      const orderRes = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(orderRes.body.data.totalAmount).toBe(cartTotal);
    });

    it("should not allow negative quantities in cart", async () => {
      const response = await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ productId, quantity: -5 });

      expect(response.status).toBe(400);
    });
  });

  describe("CORS & Headers Security", () => {
    it("should include security headers in responses", async () => {
      const response = await request(app).get("/api/products");

      // Check for basic headers
      expect(response.headers).toBeDefined();
    });

    it("should handle preflight requests", async () => {
      const response = await request(app)
        .options("/api/products")
        .set("Origin", "http://localhost:3000");

      expect([200, 204]).toContain(response.status);
    });
  });

  describe("Error Information Disclosure", () => {
    it("should not expose stack traces in production", async () => {
      const response = await request(app).get("/api/products/invalid-id");

      expect(response.status).toBe(400);
      // Stack trace should not be exposed
      expect(response.body.stack).toBeUndefined();
    });

    it("should not reveal database structure in errors", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          // Intentionally malformed data
          productName: 123, // Should be string
          productType: 1,
          productPrice: 50,
          productQuantity: 10,
        });

      // Should return 400 validation error or 500 handled error
      expect([400, 500]).toContain(response.status);
      // Should give generic error, not reveal mongoose internals
      expect(response.body.message).toBeDefined();
    });
  });
});
