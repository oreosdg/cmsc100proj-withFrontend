require("./setup");
const request = require("supertest");
const app = require("../server");

describe("Edge Cases & Boundary Tests", () => {
  let adminToken;
  let customerToken;

  beforeEach(async () => {
    const adminRes = await request(app).post("/api/auth/register").send({
      email: "admin@edge.com",
      firstName: "Admin",
      lastName: "Edge",
      password: "admin123",
      userType: "admin",
    });
    adminToken = adminRes.body.data.token;

    const customerRes = await request(app).post("/api/auth/register").send({
      email: "customer@edge.com",
      firstName: "Customer",
      lastName: "Edge",
      password: "customer123",
    });
    customerToken = customerRes.body.data.token;
  });

  describe("Product Edge Cases", () => {
    it("should handle zero quantity product", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Out of Stock",
          productDescription: "No inventory",
          productType: 1,
          productPrice: 50,
          productQuantity: 0,
        });

      expect(response.status).toBe(201);
      expect(response.body.data.productQuantity).toBe(0);
    });

    it("should handle very large quantity", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Bulk Item",
          productDescription: "Massive inventory",
          productType: 1,
          productPrice: 10,
          productQuantity: 999999,
        });

      expect(response.status).toBe(201);
      expect(response.body.data.productQuantity).toBe(999999);
    });

    it("should handle decimal prices", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Decimal Price",
          productDescription: "Has cents",
          productType: 1,
          productPrice: 99.99,
          productQuantity: 10,
        });

      expect(response.status).toBe(201);
      expect(response.body.data.productPrice).toBe(99.99);
    });

    it("should handle special characters in product name", async () => {
      const specialNames = [
        "Tom@toes!",
        "Carrots & Peas",
        "50% Off Items",
        "Product (Limited Edition)",
      ];

      for (const name of specialNames) {
        const response = await request(app)
          .post("/api/products")
          .set("Authorization", `Bearer ${adminToken}`)
          .send({
            productName: name,
            productDescription: "Special character test",
            productType: 1,
            productPrice: 50,
            productQuantity: 10,
          });

        expect(response.status).toBe(201);
      }
    });

    it("should handle unicode characters in product names", async () => {
      const unicodeNames = [
        "Tömatös", // German
        "Tómatés", // Spanish
        "番茄", // Chinese
        "トマト", // Japanese
      ];

      for (const name of unicodeNames) {
        const response = await request(app)
          .post("/api/products")
          .set("Authorization", `Bearer ${adminToken}`)
          .send({
            productName: name,
            productDescription: "Unicode test",
            productType: 1,
            productPrice: 50,
            productQuantity: 10,
          });

        expect(response.status).toBe(201);
      }
    });
  });

  describe("Cart Edge Cases", () => {
    let productId;

    beforeEach(async () => {
      const productRes = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Cart Test Product",
          productDescription: "For cart testing",
          productType: 1,
          productPrice: 100,
          productQuantity: 50,
        });
      productId = productRes.body.data._id;
    });

    it("should handle adding same product multiple times", async () => {
      // Add product 5 times
      for (let i = 0; i < 5; i++) {
        await request(app)
          .post("/api/cart")
          .set("Authorization", `Bearer ${customerToken}`)
          .send({ productId, quantity: 1 });
      }

      const cartRes = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(cartRes.body.data.items[0].quantity).toBe(5);
    });

    it("should handle updating to quantity 1", async () => {
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ productId, quantity: 5 });

      const response = await request(app)
        .put(`/api/cart/${productId}`)
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ quantity: 1 });

      expect(response.status).toBe(200);
      expect(response.body.data.items[0].quantity).toBe(1);
    });

    it("should handle cart with maximum available quantity", async () => {
      const response = await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ productId, quantity: 50 }); // Max available

      expect(response.status).toBe(200);
      expect(response.body.data.items[0].quantity).toBe(50);
    });
  });

  describe("Order Edge Cases", () => {
    let productId;

    beforeEach(async () => {
      const productRes = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Order Test Product",
          productDescription: "For order testing",
          productType: 1,
          productPrice: 75.5,
          productQuantity: 100,
        });
      productId = productRes.body.data._id;
    });

    it("should handle order with decimal total", async () => {
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ productId, quantity: 3 });

      const orderRes = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(orderRes.status).toBe(201);
      expect(orderRes.body.data.totalAmount).toBe(226.5); // 3 * 75.50
    });

    it("should generate unique transaction IDs", async () => {
      const transactionIds = new Set();

      // Create 5 orders
      for (let i = 0; i < 5; i++) {
        await request(app)
          .post("/api/cart")
          .set("Authorization", `Bearer ${customerToken}`)
          .send({ productId, quantity: 1 });

        const orderRes = await request(app)
          .post("/api/orders")
          .set("Authorization", `Bearer ${customerToken}`);

        transactionIds.add(orderRes.body.data.transactionId);
      }

      // All transaction IDs should be unique
      expect(transactionIds.size).toBe(5);
    });
  });

  describe("User Registration Edge Cases", () => {
    it("should handle very long names", async () => {
      const longName = "A".repeat(100);
      const response = await request(app).post("/api/auth/register").send({
        email: "longname@test.com",
        firstName: longName,
        lastName: longName,
        password: "password123",
      });

      expect([201, 400]).toContain(response.status);
    });

    it("should handle names with special characters", async () => {
      const names = [
        { firstName: "O'Brien", lastName: "Smith" },
        { firstName: "Jean-Pierre", lastName: "Dubois" },
        { firstName: "María", lastName: "García" },
      ];

      for (const name of names) {
        const response = await request(app)
          .post("/api/auth/register")
          .send({
            email: `${name.firstName.toLowerCase()}@test.com`,
            ...name,
            password: "password123",
          });

        expect([201, 400]).toContain(response.status);
      }
    });

    it("should handle password at minimum length", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: "minpass@test.com",
        firstName: "Min",
        lastName: "Pass",
        password: "123456", // Exactly 6 characters
      });

      expect(response.status).toBe(201);
    });
  });

  describe("Query Parameter Edge Cases", () => {
    beforeEach(async () => {
      // Create multiple products for testing
      const products = [
        { name: "A Product", price: 10, type: 1 },
        { name: "Z Product", price: 100, type: 1 },
        { name: "M Product", price: 50, type: 2 },
      ];

      for (const product of products) {
        await request(app)
          .post("/api/products")
          .set("Authorization", `Bearer ${adminToken}`)
          .send({
            productName: product.name,
            productDescription: "Test product",
            productType: product.type,
            productPrice: product.price,
            productQuantity: 10,
          });
      }
    });

    it("should handle invalid sort parameters gracefully", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ sortBy: "invalid", order: "asc" });

      expect(response.status).toBe(200); // Should not crash
    });

    it("should handle missing order parameter", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ sortBy: "price" }); // No order specified

      expect(response.status).toBe(200);
    });

    it("should handle invalid product type filter", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ type: 999 });

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(0); // No results
    });
  });
});
