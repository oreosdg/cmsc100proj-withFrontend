require("./setup");
const request = require("supertest");
const app = require("../server");
const Product = require("../models/Product");
const User = require("../models/User");

describe("Product Routes", () => {
  let adminToken;
  let customerToken;
  let productId;

  beforeEach(async () => {
    // Create admin user
    const adminResponse = await request(app).post("/api/auth/register").send({
      email: "admin@example.com",
      firstName: "Admin",
      lastName: "User",
      password: "password123",
      userType: "admin",
    });

    adminToken = adminResponse.body.data.token;

    // Create customer user
    const customerResponse = await request(app)
      .post("/api/auth/register")
      .send({
        email: "customer@example.com",
        firstName: "Customer",
        lastName: "User",
        password: "password123",
        userType: "customer",
      });

    customerToken = customerResponse.body.data.token;

    // Create a test product
    const productResponse = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        productName: "Tomatoes",
        productDescription: "Fresh red tomatoes",
        productType: 1,
        productPrice: 50,
        productQuantity: 100,
      });

    productId = productResponse.body.data._id;
  });

  describe("GET /api/products", () => {
    it("should get all products", async () => {
      const response = await request(app).get("/api/products");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.count).toBeGreaterThan(0);
    });

    it("should get products by type", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ type: 1 });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      response.body.data.forEach((product) => {
        expect(product.productType).toBe(1);
      });
    });

    it("should sort products by price ascending", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ sortBy: "price", order: "asc" });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Check if sorted correctly
      for (let i = 0; i < response.body.data.length - 1; i++) {
        expect(response.body.data[i].productPrice).toBeLessThanOrEqual(
          response.body.data[i + 1].productPrice
        );
      }
    });

    it("should sort products by price descending", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ sortBy: "price", order: "desc" });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Check if sorted correctly
      for (let i = 0; i < response.body.data.length - 1; i++) {
        expect(response.body.data[i].productPrice).toBeGreaterThanOrEqual(
          response.body.data[i + 1].productPrice
        );
      }
    });

    it("should sort products by name ascending", async () => {
      // Create multiple products with varied names for sorting
      await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Zucchini",
          productDescription: "Green",
          productType: 1,
          productPrice: 30,
          productQuantity: 15,
        });

      await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Apple",
          productDescription: "Red",
          productType: 2,
          productPrice: 20,
          productQuantity: 50,
        });

      const response = await request(app)
        .get("/api/products")
        .query({ sortBy: "name", order: "asc" });

      expect(response.status).toBe(200);
      const names = response.body.data.map((p) => p.productName);
      for (let i = 0; i < names.length - 1; i++) {
        expect(names[i].localeCompare(names[i + 1])).toBeLessThanOrEqual(0);
      }
    });

    it("should sort products by name descending", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ sortBy: "name", order: "desc" });

      expect(response.status).toBe(200);
      const names = response.body.data.map((p) => p.productName);
      for (let i = 0; i < names.length - 1; i++) {
        expect(names[i].localeCompare(names[i + 1])).toBeGreaterThanOrEqual(0);
      }
    });

    it("should sort products by quantity ascending", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ sortBy: "quantity", order: "asc" });

      expect(response.status).toBe(200);
      const quantities = response.body.data.map((p) => p.productQuantity);
      for (let i = 0; i < quantities.length - 1; i++) {
        expect(quantities[i]).toBeLessThanOrEqual(quantities[i + 1]);
      }
    });

    it("should sort products by quantity descending", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ sortBy: "quantity", order: "desc" });

      expect(response.status).toBe(200);
      const quantities = response.body.data.map((p) => p.productQuantity);
      for (let i = 0; i < quantities.length - 1; i++) {
        expect(quantities[i]).toBeGreaterThanOrEqual(quantities[i + 1]);
      }
    });

    it("should sort products by type ascending", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ sortBy: "type", order: "asc" });

      expect(response.status).toBe(200);
      const types = response.body.data.map((p) => p.productType);
      for (let i = 0; i < types.length - 1; i++) {
        expect(types[i]).toBeLessThanOrEqual(types[i + 1]);
      }
    });

    it("should sort products by type descending", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ sortBy: "type", order: "desc" });

      expect(response.status).toBe(200);
      const types = response.body.data.map((p) => p.productType);
      for (let i = 0; i < types.length - 1; i++) {
        expect(types[i]).toBeGreaterThanOrEqual(types[i + 1]);
      }
    });

    it("should handle unknown sort field gracefully", async () => {
      const response = await request(app)
        .get("/api/products")
        .query({ sortBy: "unknown" });

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeGreaterThan(0);
    });
  });

  describe("GET /api/products/:id", () => {
    it("should get a product by id", async () => {
      const response = await request(app).get(`/api/products/${productId}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data._id).toBe(productId);
      expect(response.body.data.productName).toBe("Tomatoes");
    });

    it("should fail with invalid product id", async () => {
      const response = await request(app).get("/api/products/invalidid");

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should fail with non-existent product id", async () => {
      const response = await request(app).get(
        "/api/products/507f1f77bcf86cd799439011"
      );

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe("POST /api/products", () => {
    it("should create a product as admin", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Lettuce",
          productDescription: "Fresh green lettuce",
          productType: 1,
          productPrice: 30,
          productQuantity: 50,
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.productName).toBe("Lettuce");
    });

    it("should fail as customer", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          productName: "Lettuce",
          productDescription: "Fresh green lettuce",
          productType: 1,
          productPrice: 30,
          productQuantity: 50,
        });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it("should fail without authentication", async () => {
      const response = await request(app).post("/api/products").send({
        productName: "Lettuce",
        productDescription: "Fresh green lettuce",
        productType: 1,
        productPrice: 30,
        productQuantity: 50,
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should fail with invalid data", async () => {
      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "",
          productDescription: "Fresh green lettuce",
          productType: 1,
          productPrice: 30,
          productQuantity: 50,
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe("PUT /api/products/:id", () => {
    it("should update a product as admin", async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productPrice: 60,
          productQuantity: 120,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.productPrice).toBe(60);
      expect(response.body.data.productQuantity).toBe(120);
    });

    it("should fail as customer", async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          productPrice: 60,
        });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe("DELETE /api/products/:id", () => {
    it("should delete a product as admin", async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Verify product is deleted
      const getResponse = await request(app).get(`/api/products/${productId}`);
      expect(getResponse.status).toBe(404);
    });

    it("should fail as customer", async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .set("Authorization", `Bearer ${customerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });
});
