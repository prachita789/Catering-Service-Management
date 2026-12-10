
import mongoose from "mongoose";
import dotenv from "dotenv";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BSON } from "mongodb";

// Resolve the backend directory
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(__dirname, "..");

// Load environment variables
dotenv.config({
  path: path.join(backendDir, ".env"),
});

const backupMenus = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully.");

    const db = mongoose.connection.db;

    // Verify the database before proceeding
    if (db.databaseName !== "cateringDB") {
      throw new Error("Unexpected database. Backup cancelled.");
    }

    // Read original MongoDB documents
    const menus = await db
      .collection("menus")
      .find({})
      .toArray();

    if (menus.length === 0) {
      throw new Error("No menu records found.");
    }

    // Create backup directory
    const backupDir = path.join(backendDir, "backups");

    await fs.mkdir(backupDir, {
      recursive: true,
    });

    // Generate a unique backup filename
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-");

    const backupFile = path.join(
      backupDir,
      `menus-backup-${timestamp}.json`
    );

    // Save MongoDB Extended JSON
    await fs.writeFile(
      backupFile,
      BSON.EJSON.stringify(menus, null, 2, {
        relaxed: false,
      }),
      { flag: "wx" }
    );

    console.log("Backup completed successfully.");
    console.log(`Total dishes backed up: ${menus.length}`);
    console.log(`Backup saved at: ${backupFile}`);

  } catch (error) {
    console.error("Backup failed:", error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
};

backupMenus();
