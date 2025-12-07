require("./setup");
const request = require("supertest");
const app = require("../server");
const Product = require("../models/Product");

describe("Cart Routes", () => {
  let token;
  let productId;

  beforeEach(async () => {
    // Create user
    const registerResponse = await request(app)
      .post("/api/auth/register")
      .send({
        email: "test@example.com",
        firstName: "John",
        lastName: "Doe",
        password: "password123",
      });

    token = registerResponse.body.data.token;

    // Create a test product
    const adminResponse = await request(app).post("/api/auth/register").send({
      email: "admin@example.com",
      firstName: "Admin",
      lastName: "User",
      password: "password123",
      userType: "admin",
    });

    const adminToken = adminResponse.body.data.token;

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

  describe("GET /api/cart", () => {
    it("should get user cart", async () => {
      const response = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.userId).toBeDefined();
      expect(Array.isArray(response.body.data.items)).toBe(true);
    });

    it("should fail without authentication", async () => {
      const response = await request(app).get("/api/cart");

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe("POST /api/cart", () => {
    it("should add item to cart", async () => {
      const response = await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${token}`)
        .send({
          productId: productId,
          quantity: 2,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.items.length).toBeGreaterThan(0);
      expect(response.body.data.items[0].quantity).toBe(2);
    });

    it("should increment quantity if item already in cart", async () => {
      // Add item first time
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${token}`)
        .send({
          productId: productId,
          quantity: 2,
        });

      // Add same item second time
      const response = await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${token}`)
        .send({
          productId: productId,
          quantity: 3,
        });

      expect(response.status).toBe(200);
      expect(response.body.data.items[0].quantity).toBe(5);
    });

    it("should fail with invalid quantity", async () => {
      const response = await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${token}`)
        .send({
          productId: productId,
          quantity: 0,
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should fail if product does not exist", async () => {
      const response = await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${token}`)
        .send({
          productId: "507f1f77bcf86cd799439011",
          quantity: 1,
        });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it("should fail if quantity exceeds available stock", async () => {
      const response = await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${token}`)
        .send({
          productId: productId,
          quantity: 200,
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe("PUT /api/cart/:productId", () => {
    beforeEach(async () => {
      // Add item to cart
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${token}`)
        .send({
          productId: productId,
          quantity: 2,
        });
    });

    it("should update cart item quantity", async () => {
      const response = await request(app)
        .put(`/api/cart/${productId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          quantity: 5,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.items[0].quantity).toBe(5);
    });

    it("should fail with invalid quantity", async () => {
      const response = await request(app)
        .put(`/api/cart/${productId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          quantity: 0,
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe("DELETE /api/cart/:productId", () => {
    beforeEach(async () => {
      // Add item to cart
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${token}`)
        .send({
          productId: productId,
          quantity: 2,
        });
    });

    it("should remove item from cart", async () => {
      const response = await request(app)
        .delete(`/api/cart/${productId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.items.length).toBe(0);
    });
  });

  describe("DELETE /api/cart", () => {
    beforeEach(async () => {
      // Add multiple items to cart
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${token}`)
        .send({
          productId: productId,
          quantity: 2,
        });
    });

    it("should clear entire cart", async () => {
      const response = await request(app)
        .delete("/api/cart")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.items.length).toBe(0);
      expect(response.body.data.totalPrice).toBe(0);
    });
  });

  describe("Cart Edge Cases - Extra Coverage", () => {
    let edgeToken;
    let edgeAdminToken;
    let edgeProductId;

    beforeEach(async () => {
      const adminRes = await request(app)
        .post("/api/auth/register")
        .send({
          email: `admin${Date.now()}@edge.com`,
          firstName: "Admin",
          lastName: "Test",
          password: "password123",
          userType: "admin",
        });
      edgeAdminToken = adminRes.body.data.token;

      const custRes = await request(app)
        .post("/api/auth/register")
        .send({
          email: `cust${Date.now()}@edge.com`,
          firstName: "Cust",
          lastName: "Test",
          password: "password123",
        });
      edgeToken = custRes.body.data.token;

      const prodRes = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${edgeAdminToken}`)
        .send({
          productName: "Cart Test",
          productDescription: "Test",
          productType: 1,
          productPrice: 25,
          productQuantity: 10,
        });
      edgeProductId = prodRes.body.data._id;
    });

    it("should return 400 when adding quantity exceeding available stock", async () => {
      const res = await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${edgeToken}`)
        .send({ productId: edgeProductId, quantity: 20 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should return 400 when updating to quantity exceeding available stock", async () => {
      // Add 5 items
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${edgeToken}`)
        .send({ productId: edgeProductId, quantity: 5 });

      // Try to update to 20 (exceeds 10 available)
      const res = await request(app)
        .put(`/api/cart/${edgeProductId}`)
        .set("Authorization", `Bearer ${edgeToken}`)
        .send({ quantity: 20 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should return 400 when adding invalid quantity (zero or negative)", async () => {
      const res = await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${edgeToken}`)
        .send({ productId: edgeProductId, quantity: 0 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should return 404 when updating non-existent product in cart", async () => {
      const res = await request(app)
        .put(`/api/cart/507f1f77bcf86cd799439011`)
        .set("Authorization", `Bearer ${edgeToken}`)
        .send({ quantity: 5 });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it("should add existing item to cart and increment quantity", async () => {
      // Add 3 items
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${edgeToken}`)
        .send({ productId: edgeProductId, quantity: 3 });

      // Add same product again
      const res = await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${edgeToken}`)
        .send({ productId: edgeProductId, quantity: 2 });

      expect(res.status).toBe(200);
      expect(res.body.data.items[0].quantity).toBe(5);
    });
  });
});
