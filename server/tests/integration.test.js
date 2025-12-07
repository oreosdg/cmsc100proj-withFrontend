require("./setup");
const request = require("supertest");
const app = require("../server");

describe("E2E Integration Tests", () => {
  // These will be created fresh for each test
  let adminToken;
  let productId;

  // Create admin and product before EACH test
  beforeEach(async () => {
    try {
      // Create admin user
      const adminRes = await request(app)
        .post("/api/auth/register")
        .send({
          email: `admin${Date.now()}@integration.com`, // Unique email
          firstName: "Admin",
          lastName: "User",
          password: "admin123",
          userType: "admin",
        });

      expect(adminRes.status).toBe(201);
      adminToken = adminRes.body.data.token;

      // Create test product
      const productRes = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Integration Tomatoes",
          productDescription: "Fresh red tomatoes for testing",
          productType: 1,
          productPrice: 50,
          productQuantity: 100,
        });

      expect(productRes.status).toBe(201);
      productId = productRes.body.data._id;
      expect(productId).toBeDefined();
    } catch (error) {
      console.error("Setup error:", error);
      throw error;
    }
  });

  describe("Complete Customer Journey", () => {
    it("should complete full purchase flow from registration to order", async () => {
      // Step 1: Customer registration
      const registerRes = await request(app).post("/api/auth/register").send({
        email: "customer@journey.com",
        firstName: "John",
        lastName: "Doe",
        password: "password123",
      });

      const customerToken = registerRes.body.data.token;
      expect(registerRes.status).toBe(201);
      expect(customerToken).toBeDefined();

      // Step 2: Browse products
      const productsRes = await request(app)
        .get("/api/products")
        .query({ sortBy: "price", order: "asc" });

      expect(productsRes.status).toBe(200);
      expect(productsRes.body.data.length).toBeGreaterThan(0);

      // Step 3: View specific product
      const productRes = await request(app).get(`/api/products/${productId}`);

      expect(productRes.status).toBe(200);
      expect(productRes.body.success).toBe(true);
      expect(productRes.body.data.productName).toBe("Integration Tomatoes");

      // Step 4: Add to cart (twice to test quantity accumulation)
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ productId, quantity: 2 });

      const cartRes2 = await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ productId, quantity: 3 });

      expect(cartRes2.status).toBe(200);
      expect(cartRes2.body.data.items[0].quantity).toBe(5); // 2 + 3

      // Step 5: View cart
      const viewCartRes = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(viewCartRes.status).toBe(200);
      expect(viewCartRes.body.data.totalPrice).toBe(250); // 5 * 50

      // Step 6: Update cart quantity
      const updateCartRes = await request(app)
        .put(`/api/cart/${productId}`)
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ quantity: 3 });

      expect(updateCartRes.status).toBe(200);
      expect(updateCartRes.body.data.items[0].quantity).toBe(3);

      // Step 7: Create order
      const orderRes = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(orderRes.status).toBe(201);
      expect(orderRes.body.data.totalAmount).toBe(150); // 3 * 50
      expect(orderRes.body.data.transactionId).toBeDefined();

      const orderId = orderRes.body.data._id;

      // Step 8: Verify cart is empty
      const emptyCartRes = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(emptyCartRes.body.data.items.length).toBe(0);
      expect(emptyCartRes.body.data.totalPrice).toBe(0);

      // Step 9: View order history
      const ordersRes = await request(app)
        .get("/api/orders")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(ordersRes.status).toBe(200);
      expect(ordersRes.body.data.length).toBe(1);

      // Step 10: View specific order
      const orderDetailRes = await request(app)
        .get(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${customerToken}`);

      expect(orderDetailRes.status).toBe(200);
      expect(orderDetailRes.body.data._id).toBe(orderId);
    });

    it("should handle order cancellation with product restoration", async () => {
      // Register new customer
      const registerRes = await request(app).post("/api/auth/register").send({
        email: "cancel@test.com",
        firstName: "Cancel",
        lastName: "User",
        password: "password123",
      });

      const token = registerRes.body.data.token;
      expect(token).toBeDefined();

      // Check initial product quantity
      const initialProduct = await request(app).get(
        `/api/products/${productId}`
      );

      expect(initialProduct.status).toBe(200);
      expect(initialProduct.body.success).toBe(true);
      expect(initialProduct.body.data).toBeDefined();

      const initialQty = initialProduct.body.data.productQuantity;

      // Add to cart and create order
      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${token}`)
        .send({ productId, quantity: 5 });

      const orderRes = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${token}`);

      expect(orderRes.status).toBe(201);
      expect(orderRes.body.data).toBeDefined();

      const orderId = orderRes.body.data._id;

      // Check product quantity decreased
      const afterOrderProduct = await request(app).get(
        `/api/products/${productId}`
      );
      expect(afterOrderProduct.status).toBe(200);
      expect(afterOrderProduct.body.data.productQuantity).toBe(initialQty - 5);

      // Cancel order
      const cancelRes = await request(app)
        .delete(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.orderStatus).toBe(2); // Canceled

      // Verify product quantity restored
      const finalProduct = await request(app).get(`/api/products/${productId}`);
      expect(finalProduct.status).toBe(200);
      expect(finalProduct.body.data.productQuantity).toBe(initialQty);
    });
  });

  describe("Admin Complete Workflow", () => {
    it("should handle complete admin operations", async () => {
      // Step 1: Admin views dashboard
      const statsRes = await request(app)
        .get("/api/admin/stats")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(statsRes.status).toBe(200);
      expect(statsRes.body.success).toBe(true);
      expect(statsRes.body.data.totalProducts).toBeGreaterThan(0);

      // Step 2: Admin views all users
      const usersRes = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(usersRes.status).toBe(200);
      expect(usersRes.body.data.length).toBeGreaterThan(0);

      // Step 3: Admin creates low stock product
      const lowStockRes = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productName: "Low Stock Item",
          productDescription: "Product with low inventory",
          productType: 2,
          productPrice: 100,
          productQuantity: 5,
        });

      expect(lowStockRes.status).toBe(201);

      // Step 4: Admin checks for low stock alerts
      const statsWithLowStock = await request(app)
        .get("/api/admin/stats")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(statsWithLowStock.status).toBe(200);
      expect(statsWithLowStock.body.data.lowStockProducts).toBeGreaterThan(0);

      // Step 5: Admin views all orders
      const ordersRes = await request(app)
        .get("/api/admin/orders")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(ordersRes.status).toBe(200);

      // Step 6: Admin views sales report
      const salesRes = await request(app)
        .get("/api/admin/sales")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(salesRes.status).toBe(200);
      expect(salesRes.body.data.summary).toBeDefined();
    });

    it("should update order status and track changes", async () => {
      // Create customer and order
      const customerRes = await request(app).post("/api/auth/register").send({
        email: "statustest@test.com",
        firstName: "Status",
        lastName: "Tester",
        password: "password123",
      });

      const customerToken = customerRes.body.data.token;
      expect(customerToken).toBeDefined();

      await request(app)
        .post("/api/cart")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ productId, quantity: 2 });

      const orderRes = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${customerToken}`);

      expect(orderRes.status).toBe(201);
      expect(orderRes.body.data).toBeDefined();

      const orderId = orderRes.body.data._id;
      expect(orderId).toBeDefined();
      expect(orderRes.body.data.orderStatus).toBe(0); // Pending

      // Admin marks as completed
      const completeRes = await request(app)
        .put(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ orderStatus: 1 });

      expect(completeRes.status).toBe(200);
      expect(completeRes.body.data.orderStatus).toBe(1); // Completed

      // Verify in sales report
      const salesRes = await request(app)
        .get("/api/admin/sales")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(salesRes.status).toBe(200);
      expect(salesRes.body.data.summary.totalOrders).toBeGreaterThan(0);
    });
  });
});
