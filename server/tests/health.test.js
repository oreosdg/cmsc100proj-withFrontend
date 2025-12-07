require("./setup");
const request = require("supertest");
const app = require("../server");

describe("Health Check", () => {
  it("should return server health status", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Server is running");
    expect(response.body.timestamp).toBeDefined();
  });
});
