
import fs from "node:fs/promises";
import path from "node:path";
import { BSON } from "mongodb";

const auditBookings = async () => {
  try {
    const backupPath = process.argv[2];

    if (!backupPath) {
      throw new Error("Please provide the booking backup file path.");
    }

    const content = await fs.readFile(
      path.resolve(backupPath),
      "utf8"
    );

    const bookings = BSON.EJSON.parse(content);

    const legacyBookings = bookings.filter(
      (booking) => !booking.menuSnapshot?.length
    );

    const results = legacyBookings.map((booking) => {
      const dishCount = booking.menuIds?.length || 0;

      const canInferPrice =
        dishCount === 1 &&
        Number.isInteger(booking.guests) &&
        booking.guests > 0 &&
        Number.isFinite(booking.totalPrice) &&
        booking.totalPrice >= 0;

      return {
        bookingId: String(booking._id),
        dishes: dishCount,
        guests: booking.guests,
        totalPrice: booking.totalPrice,
        inferredPrice: canInferPrice
          ? booking.totalPrice / booking.guests
          : "Unknown",
      };
    });

    console.log("Total bookings:", bookings.length);
    console.log("Legacy bookings:", legacyBookings.length);
    console.log(
      "Bookings with snapshots:",
      bookings.length - legacyBookings.length
    );

    console.table(results);

    console.log("Read-only audit completed.");

  } catch (error) {
    console.error("Audit failed:", error.message);
    process.exitCode = 1;
  }
};

auditBookings();
