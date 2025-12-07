require("./setup");
const request = require("supertest");
const app = require("../server");
const User = require("../models/User");

describe("Authentication Routes", () => {
  describe("POST /api/auth/register", () => {
    it("should register a new user with email", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: "test@example.com",
        firstName: "John",
        lastName: "Doe",
        password: "password123",
      });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe("test@example.com");
      expect(response.body.data.token).toBeDefined();
    });

    it("should register a new user with username", async () => {
      const response = await request(app).post("/api/auth/register").send({
        username: "johndoe",
        firstName: "John",
        lastName: "Doe",
        password: "password123",
      });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.username).toBe("johndoe");
      expect(response.body.data.token).toBeDefined();
    });

    it("should register a new user with both username and email", async () => {
      const response = await request(app).post("/api/auth/register").send({
        username: "janedoe",
        email: "jane@example.com",
        firstName: "Jane",
        lastName: "Doe",
        password: "password123",
      });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.username).toBe("janedoe");
      expect(response.body.data.user.email).toBe("jane@example.com");
    });

    it("should register admin user", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: "admin@example.com",
        firstName: "Admin",
        lastName: "User",
        password: "password123",
        userType: "admin",
      });

      expect(response.status).toBe(201);
      expect(response.body.data.user.userType).toBe("admin");
    });

    it("should register user with middle name", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: "middle@example.com",
        firstName: "John",
        middleName: "Michael",
        lastName: "Doe",
        password: "password123",
      });

      expect(response.status).toBe(201);
      expect(response.body.data.user.middleName).toBe("Michael");
    });

    it("should fail if neither username nor email is provided", async () => {
      const response = await request(app).post("/api/auth/register").send({
        firstName: "John",
        lastName: "Doe",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should fail if password is too short", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: "test@example.com",
        firstName: "John",
        lastName: "Doe",
        password: "12345",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should fail if email already exists", async () => {
      // First registration
      await request(app).post("/api/auth/register").send({
        email: "test@example.com",
        firstName: "John",
        lastName: "Doe",
        password: "password123",
      });

      // Second registration with same email
      const response = await request(app).post("/api/auth/register").send({
        email: "test@example.com",
        firstName: "Jane",
        lastName: "Smith",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should fail if username already exists", async () => {
      // First registration
      await request(app).post("/api/auth/register").send({
        username: "testuser",
        firstName: "John",
        lastName: "Doe",
        password: "password123",
      });

      // Second registration with same username
      const response = await request(app).post("/api/auth/register").send({
        username: "testuser",
        firstName: "Jane",
        lastName: "Smith",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should fail if firstName is missing", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: "test@example.com",
        lastName: "Doe",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should fail if lastName is missing", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: "test@example.com",
        firstName: "John",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should hash password before storing", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: "hash@example.com",
        firstName: "John",
        lastName: "Doe",
        password: "password123",
      });

      const user = await User.findOne({ email: "hash@example.com" }).select(
        "+password"
      );
      expect(user.password).not.toBe("password123");
      expect(user.password.length).toBeGreaterThan(20); // Hashed password is longer
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      // Create test user
      await request(app).post("/api/auth/register").send({
        email: "test@example.com",
        username: "testuser",
        firstName: "John",
        lastName: "Doe",
        password: "password123",
      });
    });

    it("should login with email and correct credentials", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: "test@example.com",
        password: "password123",
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe("test@example.com");
      expect(response.body.data.token).toBeDefined();
    });

    it("should login with username and correct credentials", async () => {
      const response = await request(app).post("/api/auth/login").send({
        username: "testuser",
        password: "password123",
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.username).toBe("testuser");
      expect(response.body.data.token).toBeDefined();
    });

    it("should fail with incorrect password", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: "test@example.com",
        password: "wrongpassword",
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should fail with non-existent email", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: "nonexistent@example.com",
        password: "password123",
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should fail with non-existent username", async () => {
      const response = await request(app).post("/api/auth/login").send({
        username: "nonexistent",
        password: "password123",
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should set auth cookie on login", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: "test@example.com",
        password: "password123",
      });

      expect(response.headers["set-cookie"]).toBeDefined();
    });

    it("should fail if neither username nor email is provided", async () => {
      const response = await request(app).post("/api/auth/login").send({
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should fail if password is missing", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: "test@example.com",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe("POST /api/auth/logout", () => {
    let token;

    beforeEach(async () => {
      const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({
          email: "test@example.com",
          firstName: "John",
          lastName: "Doe",
          password: "password123",
        });

      token = registerResponse.body.data.token;
    });

    it("should logout user", async () => {
      const response = await request(app)
        .post("/api/auth/logout")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it("should fail without authentication", async () => {
      const response = await request(app).post("/api/auth/logout");

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should clear auth cookie on logout", async () => {
      const response = await request(app)
        .post("/api/auth/logout")
        .set("Authorization", `Bearer ${token}`);

      expect(response.headers["set-cookie"]).toBeDefined();
    });
  });

  describe("GET /api/auth/me", () => {
    let token;

    beforeEach(async () => {
      const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({
          email: "test@example.com",
          firstName: "John",
          lastName: "Doe",
          password: "password123",
        });

      token = registerResponse.body.data.token;
    });

    it("should get current user", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe("test@example.com");
    });

    it("should fail without authentication", async () => {
      const response = await request(app).get("/api/auth/me");

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should return complete user information", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.body.data.user).toHaveProperty("id");
      expect(response.body.data.user).toHaveProperty("email");
      expect(response.body.data.user).toHaveProperty("firstName");
      expect(response.body.data.user).toHaveProperty("lastName");
      expect(response.body.data.user).toHaveProperty("userType");
      expect(response.body.data.user).toHaveProperty("createdAt");
      expect(response.body.data.user).toHaveProperty("updatedAt");
    });

    it("should not return password in response", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.body.data.user.password).toBeUndefined();
    });
  });

  describe("Token Edge Cases", () => {
    let token;

    beforeEach(async () => {
      const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({
          email: "token@example.com",
          firstName: "Token",
          lastName: "Test",
          password: "password123",
        });

      token = registerResponse.body.data.token;
    });

    it("should handle token without Bearer prefix", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", token); // No "Bearer "

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should handle empty Authorization header", async () => {
      const response = await request(app)
        .get("/api/cart")
        .set("Authorization", "");

      expect(response.status).toBe(401);
    });

    it("should handle malformed token", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer invalid.token.here");

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should handle user deletion after token issued", async () => {
      const userId = (await User.findOne({ email: "token@example.com" }))._id;

      // Delete the user
      await User.findByIdAndDelete(userId);

      // Try to use the token
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("User not found");
    });

    it("should handle expired token format", async () => {
      const response = await request(app)
        .get("/api/cart")
        .set(
          "Authorization",
          "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.expired"
        );

      expect(response.status).toBe(401);
    });

    it("should handle token with extra spaces", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer  ${token}  `); // Extra spaces

      // Should either trim and work, or fail gracefully
      expect([200, 401]).toContain(response.status);
    });

    it("should reject token in query parameter", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .query({ token: token });

      expect(response.status).toBe(401);
    });

    it("should reject token in request body", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .send({ token: token });

      expect(response.status).toBe(401);
    });
  });

  describe("Security Tests", () => {
    it("should not expose internal server errors", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: "test@example.com",
        password: "password123",
      });

      expect(response.body.stack).toBeUndefined();
    });

    it("should handle SQL injection attempt in email", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: "admin'--",
        password: "password",
      });

      expect(response.status).toBe(401);
    });

    it("should handle NoSQL injection in login", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: { $ne: null },
          password: { $ne: null },
        });

      expect([400, 401]).toContain(response.status);
    });

    it("should trim whitespace from email", async () => {
      await request(app).post("/api/auth/register").send({
        email: "  trimtest@example.com  ",
        firstName: "Trim",
        lastName: "Test",
        password: "password123",
      });

      const response = await request(app).post("/api/auth/login").send({
        email: "trimtest@example.com",
        password: "password123",
      });

      expect(response.status).toBe(200);
    });
  });
});
