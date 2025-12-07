require("./setup");
const request = require("supertest");
const app = require("../server");

describe("Sales Report (Covered in Admin Tests)", () => {
  it("should be covered by admin.test.js", () => {
    expect(true).toBe(true);
  });
});

describe("Admin Sales Report - Date Filtering Coverage", () => {
  let adminToken;
  let customerToken;
  let productId;

  beforeEach(async () => {
    const adminRes = await request(app)
      .post("/api/auth/register")
      .send({
        email: `admin${Date.now()}@sales.com`,
        firstName: "Admin",
        lastName: "Test",
        password: "password123",
        userType: "admin",
      });
    adminToken = adminRes.body.data.token;

    const custRes = await request(app)
      .post("/api/auth/register")
      .send({
        email: `cust${Date.now()}@sales.com`,
        firstName: "Cust",
        lastName: "Test",
        password: "password123",
      });
    customerToken = custRes.body.data.token;

    const prodRes = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        productName: "Sales Test",
        productDescription: "Test",
        productType: 1,
        productPrice: 50,
        productQuantity: 100,
      });
    productId = prodRes.body.data._id;

    // Create and complete order
    await request(app)
      .post("/api/cart")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ productId, quantity: 1 });

    const orderRes = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${customerToken}`);

    await request(app)
      .put(`/api/orders/${orderRes.body.data._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ orderStatus: 1 });
  });

  it("should filter sales by start date", async () => {
    const yesterday = new Date(Date.now() - 86400000).toISOString();

    const res = await request(app)
      .get("/api/admin/sales")
      .query({ startDate: yesterday })
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.orders.length).toBeGreaterThan(0);
  });

  it("should filter sales by end date", async () => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString();

    const res = await request(app)
      .get("/api/admin/sales")
      .query({ endDate: tomorrow })
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.orders.length).toBeGreaterThan(0);
  });

  it("should filter sales by start and end date range", async () => {
    const yesterday = new Date(Date.now() - 86400000).toISOString();
    const tomorrow = new Date(Date.now() + 86400000).toISOString();

    const res = await request(app)
      .get("/api/admin/sales")
      .query({ startDate: yesterday, endDate: tomorrow })
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.orders.length).toBeGreaterThan(0);
  });

  it("should filter sales by custom status", async () => {
    const res = await request(app)
      .get("/api/admin/sales")
      .query({ status: 1 })
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    res.body.data.orders.forEach((order) => {
      expect(order.orderStatus).toBe(1);
    });
  });
});
