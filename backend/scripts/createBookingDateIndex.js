
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

async function createBookingDateIndex() {
  try {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

    if (!uri) {
      throw new Error("MongoDB connection URI is missing.");
    }

    await mongoose.connect(uri);

    if (mongoose.connection.name !== "cateringDB") {
      throw new Error("Unexpected database. Operation stopped.");
    }

    const bookings = mongoose.connection.db.collection("bookings");

    // Create the partial unique index
    const indexName = await bookings.createIndex(
      { eventDay: 1 },
      {
        unique: true,
        partialFilterExpression: {
          status: "confirmed",
        },
        name: "unique_confirmed_event_day",
      }
    );

    console.log("Index created or already exists:", indexName);

    // Read index configuration from MongoDB
    const indexes = await bookings.indexes();

    const index = indexes.find(
      (item) => item.name === "unique_confirmed_event_day"
    );

    if (
      !index ||
      index.unique !== true ||
      index.key.eventDay !== 1 ||
      Object.keys(index.key).length !== 1 ||
      index.partialFilterExpression?.status !== "confirmed" ||
      Object.keys(index.partialFilterExpression).length !== 1
    ) {
      throw new Error("Index verification failed.");
    }

    console.log("\nIndex configuration:");
    console.log(JSON.stringify(index, null, 2));

    console.log("\nIndex verification passed.");
    console.log("Total bookings:", await bookings.countDocuments());

  } catch (error) {
    console.error("Index creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createBookingDateIndex();
