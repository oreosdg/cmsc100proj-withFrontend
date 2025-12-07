require("dotenv").config({ path: ".env.test" });
const mongoose = require("mongoose");

// Connect to test database before running tests
beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
});

// Disconnect from database after all tests
afterAll(async () => {
  await mongoose.disconnect();
});

// Clear all collections before each test
beforeEach(async () => {
  const collections = mongoose.connection.collections;

  for (const key in collections) {
    const collection = collections[key];
    await collection.deleteMany({});
  }
});
