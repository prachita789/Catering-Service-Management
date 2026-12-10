
import mongoose from "mongoose";
import dotenv from "dotenv";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BSON } from "mongodb";

// Resolve backend directory
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(__dirname, "..");

// Load environment variables
dotenv.config({
  path: path.join(backendDir, ".env"),
});

const backupBookingsAndOrders = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully.");

    const db = mongoose.connection.db;

    // Verify database
    if (db.databaseName !== "cateringDB") {
      throw new Error("Unexpected database. Backup cancelled.");
    }

    const collections = ["bookings", "orders"];

    // Verify both collections exist
    const existingCollections = await db
      .listCollections({}, { nameOnly: true })
      .toArray();

    const collectionNames = existingCollections.map(
      (collection) => collection.name
    );

    for (const name of collections) {
      if (!collectionNames.includes(name)) {
        throw new Error(`Collection "${name}" does not exist.`);
      }
    }

    // Create backup directory
    const backupDir = path.join(backendDir, "backups");

    await fs.mkdir(backupDir, {
      recursive: true,
    });

    // Use the same timestamp for both backups
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-");

    for (const name of collections) {
      const documents = await db
        .collection(name)
        .find({})
        .toArray();

      const backupFile = path.join(
        backupDir,
        `${name}-backup-${timestamp}.json`
      );

      // Preserve MongoDB ObjectIds, dates and numeric types
      await fs.writeFile(
        backupFile,
        BSON.EJSON.stringify(documents, null, 2, {
          relaxed: false,
        }),
        { flag: "wx" }
      );

      // Verify the saved backup
      const savedContent = await fs.readFile(
        backupFile,
        "utf8"
      );

      const verifiedDocuments = BSON.EJSON.parse(
        savedContent,
        { relaxed: false }
      );

      if (
        !Array.isArray(verifiedDocuments) ||
        verifiedDocuments.length !== documents.length
      ) {
        throw new Error(`Backup verification failed for ${name}.`);
      }

      console.log(`\nCollection: ${name}`);
      console.log(`Records backed up: ${documents.length}`);
      console.log(`Backup saved at: ${backupFile}`);
      console.log("Backup verification passed.");
    }

    console.log("\nAll backups completed successfully.");

  } catch (error) {
    console.error("Backup failed:", error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
};

backupBookingsAndOrders();
