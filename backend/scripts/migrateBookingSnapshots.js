
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({
  path: path.resolve(__dirname, "../.env"),
});

const migrateSnapshots = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    const db = mongoose.connection.db;

    if (db.databaseName !== "cateringDB") {
      throw new Error("Unexpected database. Migration cancelled.");
    }

    const apply = process.argv.includes("--apply");
    const bookings = db.collection("bookings");

    const candidates = [
      {
        id: "6b0f040b7c3b11e92db71f4a",
        menuId: "6908ff0546d1503c8899d3f1",
        title: "Butter Chicken",
        guests: 100,
        price: 360,
      },
      {
        id: "6b0f05b57c3b11e92db71f5a",
        menuId: "6908ff0546d1503c8899d3f1",
        title: "Butter Chicken",
        guests: 100,
        price: 360,
      },
      {
        id: "6b0f061c7c3b11e92db71f63",
        menuId: "6908ff0546d1503c8899d3f1",
        title: "Butter Chicken",
        guests: 100,
        price: 360,
      },
      {
        id: "6b103493a5beea74e5807e7f",
        menuId: "6908f28846d1503c8899d3c5",
        title: "Hyderabadi Chicken Biryani",
        guests: 50,
        price: 350,
      },
    ];

    const operations = [];

    for (const item of candidates) {
      const menuId = new mongoose.Types.ObjectId(item.menuId);

      const filter = {
        _id: new mongoose.Types.ObjectId(item.id),
        guests: item.guests,
        totalPrice: item.guests * item.price,
        menuIds: [menuId],
        $or: [
          { menuSnapshot: { $exists: false } },
          { menuSnapshot: { $size: 0 } },
        ],
      };

      const booking = await bookings.findOne(filter);

      if (!booking) {
        throw new Error(
          `Booking ${item.id} does not match migration criteria.`
        );
      }

      operations.push({
        updateOne: {
          filter,
          update: {
            $set: {
              menuSnapshot: [
                {
                  menuId,
                  title: item.title,
                  price: item.price,
                },
              ],
            },
          },
        },
      });
    }

    console.table(
      candidates.map((item) => ({
        bookingId: item.id,
        dish: item.title,
        price: item.price,
        totalPrice: item.guests * item.price,
      }))
    );

    console.log("Eligible bookings:", operations.length);

    if (!apply) {
      console.log("Dry run completed. No records modified.");
      return;
    }

    const result = await bookings.bulkWrite(operations);

    console.log("Matched records:", result.matchedCount);
    console.log("Modified records:", result.modifiedCount);

    if (result.modifiedCount !== operations.length) {
      throw new Error("Migration count mismatch. Review records.");
    }

    console.log("Migration completed successfully.");

  } catch (error) {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
};

migrateSnapshots();
