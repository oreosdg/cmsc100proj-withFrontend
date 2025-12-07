require("./setup");
const request = require("supertest");
const app = require("../server");

describe("Admin Routes", () => {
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
      });

    customerToken = customerResponse.body.data.token;

    // Create a product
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

    // Add to cart and create order
    await request(app)
      .post("/api/cart")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        productId: productId,
        quantity: 2,
      });

    const orderResponse = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${customerToken}`);

    // Complete the order
    await request(app)
      .put(`/api/orders/${orderResponse.body.data._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        orderStatus: 1,
      });
  });

  describe("GET /api/admin/users", () => {
    it("should get all users as admin", async () => {
      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.count).toBeGreaterThan(0);
    });

    it("should fail as customer", async () => {
      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it("should fail without authentication", async () => {
      const response = await request(app).get("/api/admin/users");

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe("GET /api/admin/orders", () => {
    it("should get all orders as admin", async () => {
      const response = await request(app)
        .get("/api/admin/orders")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.count).toBeGreaterThan(0);
    });

    it("should filter by status", async () => {
      const response = await request(app)
        .get("/api/admin/orders")
        .query({ status: 1 })
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      response.body.data.forEach((order) => {
        expect(order.orderStatus).toBe(1);
      });
    });

    it("should fail as customer", async () => {
      const response = await request(app)
        .get("/api/admin/orders")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe("GET /api/admin/sales", () => {
    it("should get sales report", async () => {
      const response = await request(app)
        .get("/api/admin/sales")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.summary).toBeDefined();
      expect(response.body.data.orders).toBeDefined();
      expect(response.body.data.productSales).toBeDefined();
    });

    it("should calculate correct totals", async () => {
      const response = await request(app)
        .get("/api/admin/sales")
        .set("Authorization", `Bearer ${adminToken}`);

      const { summary } = response.body.data;
      expect(summary.totalSales).toBe(100); // 2 * 50
      expect(summary.totalOrders).toBe(1);
      expect(summary.averageOrderValue).toBe(100);
    });

    it("should fail as customer", async () => {
      const response = await request(app)
        .get("/api/admin/sales")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe("GET /api/admin/stats", () => {
    it("should get dashboard statistics", async () => {
      const response = await request(app)
        .get("/api/admin/stats")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.totalUsers).toBeGreaterThan(0);
      expect(response.body.data.totalProducts).toBeGreaterThan(0);
      expect(response.body.data.totalOrders).toBeGreaterThan(0);
      expect(response.body.data.totalRevenue).toBeGreaterThan(0);
    });

    it("should identify low stock items", async () => {
      // Create a low stock product
      await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Low Stock Item",
          productDescription: "Item with low stock",
          productType: 2,
          productPrice: 100,
          productQuantity: 5,
        });

      const response = await request(app)
        .get("/api/admin/stats")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.body.data.lowStockProducts).toBeGreaterThan(0);
    });

    it("should fail as customer", async () => {
      const response = await request(app)
        .get("/api/admin/stats")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  // Transaction controller tests removed: transaction management is handled
  // via order endpoints in `orderController`.
});
