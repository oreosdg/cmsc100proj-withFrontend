require("./setup");
const request = require("supertest");
const app = require("../server");
const Product = require("../models/Product");

describe("Order Routes", () => {
  let token;
  let adminToken;
  let productId;
  let orderId;

  beforeEach(async () => {
    // Create customer user
    const registerResponse = await request(app)
      .post("/api/auth/register")
      .send({
        email: "customer@example.com",
        firstName: "John",
        lastName: "Doe",
        password: "password123",
      });

    token = registerResponse.body.data.token;

    // Create admin user
    const adminResponse = await request(app).post("/api/auth/register").send({
      email: "admin@example.com",
      firstName: "Admin",
      lastName: "User",
      password: "password123",
      userType: "admin",
    });

    adminToken = adminResponse.body.data.token;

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

    // Add item to cart
    await request(app)
      .post("/api/cart")
      .set("Authorization", `Bearer ${token}`)
      .send({
        productId: productId,
        quantity: 2,
      });
  });

  describe("POST /api/orders", () => {
    it("should create an order from cart", async () => {
      const response = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.transactionId).toBeDefined();
      expect(response.body.data.items.length).toBe(1);
      expect(response.body.data.totalAmount).toBe(100); // 2 * 50
      expect(response.body.data.orderStatus).toBe(0); // Pending
    });

    it("should fail if cart is empty", async () => {
      // Clear cart
      await request(app)
        .delete("/api/cart")
        .set("Authorization", `Bearer ${token}`);

      const response = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should reduce product quantity", async () => {
      // Create order
      await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${token}`);

      // Check product quantity
      const productResponse = await request(app).get(
        `/api/products/${productId}`
      );

      expect(productResponse.body.data.productQuantity).toBe(98); // 100 - 2
    });

    it("should clear cart after creating order", async () => {
      // Create order
      await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${token}`);

      // Check cart
      const cartResponse = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${token}`);

      expect(cartResponse.body.data.items.length).toBe(0);
    });
  });

  describe("GET /api/orders", () => {
    beforeEach(async () => {
      // Create an order
      const orderResponse = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${token}`);

      orderId = orderResponse.body.data._id;
    });

    it("should get user orders", async () => {
      const response = await request(app)
        .get("/api/orders")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it("should filter orders by status", async () => {
      const response = await request(app)
        .get("/api/orders")
        .query({ status: 0 })
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      response.body.data.forEach((order) => {
        expect(order.orderStatus).toBe(0);
      });
    });

    it("should fail without authentication", async () => {
      const response = await request(app).get("/api/orders");

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe("GET /api/orders/:id", () => {
    beforeEach(async () => {
      const orderResponse = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${token}`);

      orderId = orderResponse.body.data._id;
    });

    it("should get a single order", async () => {
      const response = await request(app)
        .get(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data._id).toBe(orderId);
    });

    it("should fail to get other user orders", async () => {
      // Create another user
      const newUserResponse = await request(app)
        .post("/api/auth/register")
        .send({
          email: "other@example.com",
          firstName: "Other",
          lastName: "User",
          password: "password123",
        });

      const newUserToken = newUserResponse.body.data.token;

      const response = await request(app)
        .get(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${newUserToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe("DELETE /api/orders/:id", () => {
    beforeEach(async () => {
      const orderResponse = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${token}`);

      orderId = orderResponse.body.data._id;
    });

    it("should cancel a pending order", async () => {
      const response = await request(app)
        .delete(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.orderStatus).toBe(2); // Canceled
    });

    it("should restore product quantity when canceled", async () => {
      // Cancel order
      await request(app)
        .delete(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${token}`);

      // Check product quantity
      const productResponse = await request(app).get(
        `/api/products/${productId}`
      );

      expect(productResponse.body.data.productQuantity).toBe(100); // Restored
    });

    it("should fail to cancel already canceled order", async () => {
      // Cancel order first time
      await request(app)
        .delete(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${token}`);

      // Try to cancel again
      const response = await request(app)
        .delete(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe("PUT /api/orders/:id", () => {
    beforeEach(async () => {
      const orderResponse = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${token}`);

      orderId = orderResponse.body.data._id;
    });

    it("should update order status as admin", async () => {
      const response = await request(app)
        .put(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          orderStatus: 1, // Complete
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.orderStatus).toBe(1);
    });

    it("should fail as regular user", async () => {
      const response = await request(app)
        .put(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          orderStatus: 1,
        });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe("Order Controller - Edge Cases", () => {
    let edgeAdminToken;
    let edgeCustomerToken;
    let edgeProductId;

    beforeEach(async () => {
      const registerCustomer = await request(app)
        .post("/api/auth/register")
        .send({
          email: `cust${Date.now()}@edge.com`,
          firstName: "Cust",
          lastName: "User",
          password: "password123",
        });
      edgeCustomerToken = registerCustomer.body.data.token;

      const registerAdmin = await request(app)
        .post("/api/auth/register")
        .send({
          email: `admin${Date.now()}@edge.com`,
          firstName: "Admin",
          lastName: "User",
          password: "password123",
          userType: "admin",
        });
      edgeAdminToken = registerAdmin.body.data.token;

      // create product with limited quantity
      const productRes = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${edgeAdminToken}`)
        .send({
          productName: "Limited",
          productDescription: "Limited stock",
          productType: 1,
          productPrice: 10,
          productQuantity: 1,
        });
      edgeProductId = productRes.body.data._id;
    });

    it("should return 400 when creating order with insufficient quantity", async () => {
      // add 1 item to cart while product quantity is 1
      const addRes = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${edgeCustomerToken}`)
        .send({
          productId: edgeProductId,
          quantity: 1,
        });

      expect(addRes.status).toBe(200);

      // Simulate stock change (someone else purchased) by setting product quantity to 0
      const updateRes = await request(app)
        .put(`/api/products/${edgeProductId}`)
        .set('Authorization', `Bearer ${edgeAdminToken}`)
        .send({ productQuantity: 0 });

      expect(updateRes.status).toBe(200);

      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${edgeCustomerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/Insufficient quantity/);
    });

    it("should return 400 for invalid orderStatus update", async () => {
      // create cart and order properly
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${edgeCustomerToken}`)
        .send({
          productId: edgeProductId,
          quantity: 1,
        });

      const orderRes = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${edgeCustomerToken}`);

      const orderId = orderRes.body.data._id;

      // attempt invalid update
      const res = await request(app)
        .put(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${edgeAdminToken}`)
        .send({ orderStatus: 99 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should return 404 when updating non-existent order", async () => {
      const res = await request(app)
        .put("/api/orders/507f1f77bcf86cd799439011")
        .set("Authorization", `Bearer ${edgeAdminToken}`)
        .send({ orderStatus: 1 });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe("Order Creation Error Paths", () => {
    let errorAdminToken;
    let errorCustomerToken;
    let errorProductId;

    beforeEach(async () => {
      const adminRes = await request(app)
        .post("/api/auth/register")
        .send({
          email: `admin${Date.now()}@order-error.com`,
          firstName: "Admin",
          lastName: "Test",
          password: "password123",
          userType: "admin",
        });
      errorAdminToken = adminRes.body.data.token;

      const custRes = await request(app)
        .post("/api/auth/register")
        .send({
          email: `cust${Date.now()}@order-error.com`,
          firstName: "Cust",
          lastName: "Test",
          password: "password123",
        });
      errorCustomerToken = custRes.body.data.token;

      const prodRes = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${errorAdminToken}`)
        .send({
          productName: "Error Test",
          productDescription: "Test",
          productType: 1,
          productPrice: 50,
          productQuantity: 100,
        });
      errorProductId = prodRes.body.data._id;
    });

    it("should return 404 when product in cart is deleted before order creation", async () => {
      // Add to cart
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${errorCustomerToken}`)
        .send({ productId: errorProductId, quantity: 1 });

      // Delete the product
      await request(app)
        .delete(`/api/products/${errorProductId}`)
        .set("Authorization", `Bearer ${errorAdminToken}`);

      // Try to create order
      const res = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${errorCustomerToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
