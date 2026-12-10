
import mongoose from "mongoose";
import dotenv from "dotenv";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BSON } from "mongodb";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(__dirname, "..");

dotenv.config({
  path: path.join(backendDir, ".env"),
});

// Migration mode
const applyChanges = process.argv[2] === "--apply";

// Existing Signature Dish IDs
const featuredIds = new Set([
  "6908e4c946d1503c8899d3b3", // Paneer Butter Masala
  "6908f28846d1503c8899d3c5", // Hyderabadi Chicken Biryani
  "69090cf831d52ad2b599d950", // Brownie with Ice Cream
]);

const migrateMenus = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully.");

    const db = mongoose.connection.db;

    // Verify correct database
    if (db.databaseName !== "cateringDB") {
      throw new Error("Unexpected database. Migration cancelled.");
    }

    const collection = db.collection("menus");

    const menus = await collection.find({}).toArray();

    // Verify expected record count
    if (menus.length !== 24) {
      throw new Error(
        `Expected 24 dishes, but found ${menus.length}.`
      );
    }

    // Verify featured dish IDs exist
    const existingIds = new Set(
      menus.map((menu) => menu._id.toString())
    );

    for (const id of featuredIds) {
      if (!existingIds.has(id)) {
        throw new Error(`Featured dish not found: ${id}`);
      }
    }

    const operations = [];
    const preview = [];

    for (const menu of menus) {
      const updates = {};

      // Preserve existing dietary classifications
      if (!Object.hasOwn(menu, "dietaryType")) {
        updates.dietaryType = "Unknown";
      }

      // Configure existing signature dishes
      if (featuredIds.has(menu._id.toString())) {
        if (menu.isFeatured !== true) {
          updates.isFeatured = true;
        }
      } else if (!Object.hasOwn(menu, "isFeatured")) {
        updates.isFeatured = false;
      }

      // Preserve existing availability settings
      if (!Object.hasOwn(menu, "isAvailable")) {
        updates.isAvailable = true;
      }

      preview.push({
        title: menu.title,
        dietaryType:
          updates.dietaryType ?? menu.dietaryType,
        isFeatured:
          updates.isFeatured ?? menu.isFeatured,
        isAvailable:
          updates.isAvailable ?? menu.isAvailable,
      });

      // Update only records requiring changes
      if (Object.keys(updates).length > 0) {
        updates.updatedAt = new Date();

        operations.push({
          updateOne: {
            filter: { _id: menu._id },
            update: { $set: updates },
          },
        });
      }
    }

    console.table(preview);

    console.log(`Total dishes: ${menus.length}`);
    console.log(`Documents to update: ${operations.length}`);

    // Dry-run mode: no database changes
    if (!applyChanges) {
      console.log("DRY RUN completed.");
      console.log("No database records were modified.");
      return;
    }

    if (operations.length === 0) {
      console.log("No updates required.");
      return;
    }

    // Require a backup before applying changes
    const backupPath = process.argv[3];

    if (!backupPath) {
      throw new Error("Backup file path is required.");
    }

    const backup = BSON.EJSON.parse(
      await fs.readFile(backupPath, "utf8")
    );

    // Compare backup with current documents
    const normalize = (documents) =>
      BSON.EJSON.stringify(
        [...documents].sort((a, b) =>
          a._id.toString().localeCompare(b._id.toString())
        ),
        null,
        0,
        { relaxed: false }
      );

    if (normalize(backup) !== normalize(menus)) {
      throw new Error(
        "Backup does not match current data. Create a fresh backup."
      );
    }

    // Apply updates
    const result = await collection.bulkWrite(operations);

    console.log("Migration completed successfully.");
    console.log(`Matched documents: ${result.matchedCount}`);
    console.log(`Modified documents: ${result.modifiedCount}`);

  } catch (error) {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
};

migrateMenus();
