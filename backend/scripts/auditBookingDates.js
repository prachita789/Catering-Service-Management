
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

function getEventDay(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return null;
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

async function auditBookingDates() {
  try {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

    if (!uri) {
      throw new Error("MongoDB connection URI is missing.");
    }

    await mongoose.connect(uri);

    if (mongoose.connection.name !== "cateringDB") {
      throw new Error("Unexpected database. Operation stopped.");
    }

    const bookings = await mongoose.connection.db
      .collection("bookings")
      .find({})
      .sort({ eventDate: 1 })
      .toArray();

    const todayIST = getEventDay(new Date());
    const confirmedDates = new Map();
    const issues = [];
    const rows = [];

    for (const booking of bookings) {
      const eventDay = getEventDay(booking.eventDate);
      const id = booking._id.toString();

      rows.push({
        bookingId: id,
        eventType: booking.eventType,
        eventDay,
        status: booking.status,
      });

      if (!eventDay) {
        issues.push(`Invalid event date: ${id}`);
        continue;
      }

      if (
        !["pending", "confirmed", "completed", "cancelled"]
          .includes(booking.status)
      ) {
        issues.push(`Invalid status: ${id}`);
      }

      if (
        booking.status === "completed" &&
        eventDay >= todayIST
      ) {
        issues.push(
          `Prematurely completed booking: ${id}`
        );
      }

      if (booking.status === "confirmed") {
        const ids = confirmedDates.get(eventDay) || [];
        ids.push(id);
        confirmedDates.set(eventDay, ids);
      }
    }

    for (const [date, ids] of confirmedDates) {
      if (ids.length > 1) {
        issues.push(
          `Duplicate confirmed bookings on ${date}: ${ids.join(", ")}`
        );
      }
    }

    console.log("Today's date (IST):", todayIST);
    console.log("Total bookings:", bookings.length);

    console.table(rows);

    console.log("\nAudit issues:", issues.length);

    if (issues.length === 0) {
      console.log("No booking date conflicts found.");
    } else {
      issues.forEach((issue) => console.log("-", issue));
    }

    console.log("\nRead-only audit completed.");

  } catch (error) {
    console.error("Audit failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

auditBookingDates();
