
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const apply = process.argv.includes("--apply");

function getEventDay(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error("Invalid event date.");
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year").value;
  const month = parts.find((p) => p.type === "month").value;
  const day = parts.find((p) => p.type === "day").value;

  return `${year}-${month}-${day}`;
}

async function migrateBookingEventDay() {
  try {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

    if (!uri) {
      throw new Error("MongoDB connection URI is missing.");
    }

    await mongoose.connect(uri);

    if (mongoose.connection.name !== "cateringDB") {
      throw new Error("Unexpected database. Operation stopped.");
    }

    const db = mongoose.connection.db;

    const collections = await db
      .listCollections({ name: "bookings" })
      .toArray();

    if (collections.length !== 1) {
      throw new Error("Bookings collection not found.");
    }

    const bookings = db.collection("bookings");
    const records = await bookings.find({}).toArray();

    const updates = [];
    const rows = [];
    const confirmedDays = new Set();
    const todayIST = getEventDay(new Date());

    // Validate all records before writing anything
    for (const booking of records) {
      const eventDay = getEventDay(booking.eventDate);
      const id = booking._id.toString();

      if (
        !["pending", "confirmed", "completed", "cancelled"]
          .includes(booking.status)
      ) {
        throw new Error(`Invalid status: ${id}`);
      }

      if (
        booking.status === "completed" &&
        eventDay >= todayIST
      ) {
        throw new Error(`Prematurely completed booking: ${id}`);
      }

      if (booking.status === "confirmed") {
        if (confirmedDays.has(eventDay)) {
          throw new Error(
            `Duplicate confirmed date: ${eventDay}`
          );
        }

        confirmedDays.add(eventDay);
      }

      const alreadyMigrated =
        booking.eventDay === eventDay;

      if (
        Object.hasOwn(booking, "eventDay") &&
        !alreadyMigrated
      ) {
        throw new Error(`Conflicting eventDay: ${id}`);
      }

      rows.push({
        bookingId: id,
        eventDay,
        status: booking.status,
        action: alreadyMigrated ? "Skip" : "Add",
      });

      if (!alreadyMigrated) {
        updates.push({
          updateOne: {
            filter: {
              _id: booking._id,
              eventDate: booking.eventDate,
              status: booking.status,
              eventDay: { $exists: false },
            },
            update: {
              $set: { eventDay },
            },
          },
        });
      }
    }

    console.log("Mode:", apply ? "APPLY" : "DRY RUN");
    console.table(rows);

    console.log("Total bookings:", records.length);
    console.log("Eligible for migration:", updates.length);
    console.log(
      "Already migrated:",
      records.length - updates.length
    );

    if (!apply) {
      console.log("Dry run completed. No records modified.");
      return;
    }

    if (updates.length === 0) {
      console.log("No migration required.");
      return;
    }

    const result = await bookings.bulkWrite(updates, {
      ordered: true,
    });

    console.log("Matched records:", result.matchedCount);
    console.log("Modified records:", result.modifiedCount);

    if (
      result.matchedCount !== updates.length ||
      result.modifiedCount !== updates.length
    ) {
      throw new Error(
        "Migration count mismatch. Re-audit before continuing."
      );
    }

    console.log("Migration completed successfully.");

  } catch (error) {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

migrateBookingEventDay();
