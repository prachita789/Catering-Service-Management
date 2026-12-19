import express from "express";
import Booking from "../models/Booking.js";
import User from "../models/User.js";
import { protect, admin } from "../middleware/authMiddleware.js";

const router = express.Router();

// Shared pagination validation
function getPagination(query) {
  const pageValue = query.page ?? "1";
  const perValue = query.per ?? "20";

  const isPositiveInteger = (value) =>
    typeof value === "string" &&
    /^[1-9]\d*$/.test(value) &&
    Number.isSafeInteger(Number(value));

  if (
    !isPositiveInteger(pageValue) ||
    !isPositiveInteger(perValue)
  ) {
    return null;
  }

  const page = Number(pageValue);
  const per = Number(perValue);
  const skip = (page - 1) * per;

  if (per > 100 || !Number.isSafeInteger(skip)) {
    return null;
  }

  return { page, per, skip };
}

// ── GET /api/admin/overview ───────────────────────────────────
router.get("/overview", protect, admin, async (req, res) => {
  try {
    const [
      totalBookings, pending, confirmed, completed, cancelled,
      revenueAgg, upcomingCount
    ] = await Promise.all([
      Booking.countDocuments(),
      Booking.countDocuments({ status: "pending" }),
      Booking.countDocuments({ status: "confirmed" }),
      Booking.countDocuments({ status: "completed" }),
      Booking.countDocuments({ status: "cancelled" }),
      Booking.aggregate([
        {
          $match: {
            status: { $in: ["confirmed", "completed"] },
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$totalPrice" },
          },
        },
      ]),
      Booking.countDocuments({
        eventDate: {
          $gte: new Date(),
          $lte: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
        status: { $in: ["pending", "confirmed"] }, // ✅ FIXED: was "eventStatus"
      }),
    ]);

    res.json({
      totalBookings, pending, confirmed, completed, cancelled,
      totalBookingValue: revenueAgg[0]?.totalRevenue || 0,
      upcomingCount,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ── GET /api/admin/bookings ───────────────────────────────────
router.get("/bookings", protect, admin, async (req, res) => {
  try {
    const pagination = getPagination(req.query);

    if (!pagination) {
      return res.status(400).json({
        message: "Invalid pagination. Page must be a positive integer and per must be between 1 and 100.",
      });
    }

    const { page, per, skip } = pagination;

    // Booking filters
    const { status, date } = req.query;
    const filter = {};

    // Validate status filter
    if (status !== undefined) {
      if (
        !["pending", "confirmed", "completed", "cancelled"].includes(status)
      ) {
        return res.status(400).json({
          message: "Invalid booking status filter.",
        });
      }

      filter.status = status;
    }

    // Validate event date filter
    if (date !== undefined) {
      if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
      ) {
        return res.status(400).json({
          message: "Invalid event date filter.",
        });
      }

      const parsed = new Date(`${date}T00:00:00Z`);

      if (
        Number.isNaN(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== date
      ) {
        return res.status(400).json({
          message: "Invalid event date filter.",
        });
      }

      filter.eventDay = date;
    }

    // First-come, first-served ordering for pending requests
    const sort =
      status === "pending"
        ? { createdAt: 1, _id: 1 }
        : { eventDate: -1, _id: -1 };

    const [items, total] = await Promise.all([
      Booking.find(filter)
        .populate("menuIds", "title price")
        .populate("user", "name email")
        .sort(sort)
        .skip(skip)
        .limit(per)
        .lean(),

      Booking.countDocuments(filter),
    ]);

    // Get the event dates displayed on the current page
    const eventDays = [
      ...new Set(
        items.map((booking) => booking.eventDay).filter(Boolean)
      ),
    ];

    // Check reserved dates across the entire bookings collection
    const reservedEventDays = await Booking.distinct("eventDay", {
      status: "confirmed",
      eventDay: { $in: eventDays },
    });

    const reservedDays = new Set(reservedEventDays);

    res.json({
      items: items.map((booking) => ({
        ...booking,
        hasDateConflict:
          booking.status === "pending" &&
          reservedDays.has(booking.eventDay),
      })),
      page,
      per,
      total,
      pages: Math.ceil(total / per),
      reservedEventDays,
    });

  } catch (err) {
    console.error("Error fetching admin bookings:", err);

    res.status(500).json({
      message: "Failed to fetch bookings.",
    });
  }
});


// PATCH: Update booking status
router.patch("/bookings/:id/status", protect, admin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, cancelReason } = req.body || {};

    // Validate booking ID
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        message: "Invalid booking ID.",
      });
    }

    // Validate requested status
    const allowedStatuses = [
      "pending",
      "confirmed",
      "completed",
      "cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid booking status.",
      });
    }

    // Require a reason for admin cancellation
    if (
      status === "cancelled" &&
      (
        typeof cancelReason !== "string" ||
        !cancelReason.trim() ||
        cancelReason.trim().length > 500
      )
    ) {
      return res.status(400).json({
        message: "Please provide a cancellation reason (1–500 characters).",
      });
    }

    // Find existing booking
    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found.",
      });
    }

    // Define valid status transitions
    const transitions = {
      pending: ["confirmed", "cancelled"],
      confirmed: ["completed", "cancelled"],
      completed: [],
      cancelled: [],
    };

    const allowedNextStatuses =
      transitions[booking.status] || [];

    if (!allowedNextStatuses.includes(status)) {
      return res.status(409).json({
        message: `Cannot change booking status from ${booking.status} to ${status}.`,
      });
    }

    // Require the current status to remain unchanged
    const filter = {
      _id: booking._id,
      status: booking.status,
    };


    // Validate event date for confirmation and completion
    if (status === "confirmed" || status === "completed") {
      const dateParts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(new Date());

      const year = dateParts.find((p) => p.type === "year").value;
      const month = dateParts.find((p) => p.type === "month").value;
      const day = dateParts.find((p) => p.type === "day").value;

      const todayStart = new Date(
        `${year}-${month}-${day}T00:00:00+05:30`
      );

      if (
        !(booking.eventDate instanceof Date) ||
        Number.isNaN(booking.eventDate.getTime())
      ) {
        return res.status(409).json({
          message: "Booking has an invalid event date.",
        });
      }

      // Prevent confirmation of past events
      if (status === "confirmed") {
        if (booking.eventDate < todayStart) {
          return res.status(409).json({
            message: "Past event bookings cannot be confirmed.",
          });
        }

        filter.eventDate = { $gte: todayStart };
      }

      // Prevent premature completion
      if (status === "completed") {
        if (booking.eventDate >= todayStart) {
          return res.status(409).json({
            message:
              "Booking can only be completed after the event day has passed.",
          });
        }

        filter.eventDate = { $lt: todayStart };
      }
    }


    // Atomic status update
    const changes = { status };

    // Store cancellation details
    if (status === "cancelled") {
      changes.cancelReason = cancelReason.trim();
      changes.cancelledBy = "admin";
    }

    const updatedBooking = await Booking.findOneAndUpdate(
      filter,
      { $set: changes },
      { returnDocument: "after", runValidators: true }
    );

    if (!updatedBooking) {
      return res.status(409).json({
        message: "Booking has changed. Refresh and try again.",
      });
    }

    // Automatically cancel competing pending requests
    if (status === "confirmed") {
      try {
        const result = await Booking.updateMany(
          {
            eventDay: updatedBooking.eventDay,
            status: "pending",
            _id: { $ne: updatedBooking._id },
          },
          {
            $set: {
              status: "cancelled",
              cancelledBy: "system",
              cancelReason:
                "This date was confirmed for another booking.",
            },
          },
          { runValidators: true }
        );

        return res.json({
          ...updatedBooking.toObject(),
          autoCancelledCount: result.modifiedCount,
        });
      } catch (error) {
        console.error(
          "Automatic booking cancellation failed:",
          error
        );

        return res.json({
          ...updatedBooking.toObject(),
          warning:
            "Booking confirmed, but competing requests may still be pending. Refresh and review them.",
        });
      }
    }
    return res.json(updatedBooking);


  } catch (error) {
    // Handle confirmed booking date conflicts
    if (
      error.code === 11000 &&
      error.keyPattern?.eventDay === 1
    ) {
      return res.status(409).json({
        message: "Another booking is already confirmed for this date.",
      });
    }

    console.error("Booking status update failed:", error);

    res.status(500).json({
      message: "Unable to update booking status.",
    });
  }

});



// ── GET /api/admin/users ──────────────────────────────────────
router.get("/users", protect, admin, async (req, res) => {
  try {
    const pagination = getPagination(req.query);

    if (!pagination) {
      return res.status(400).json({
        message: "Invalid pagination. Page must be a positive integer and per must be between 1 and 100.",
      });
    }

    const { page, per, skip } = pagination;

    const [items, total] = await Promise.all([
      User.find()
        .select("-password -__v")
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(per)
        .lean(),
      User.countDocuments(),
    ]);

    res.json({
      items,
      page,
      per,
      total,
      pages: Math.ceil(total / per),
    });
  } catch (err) {
    console.error("Error fetching admin users:", err);

    res.status(500).json({
      message: "Failed to fetch users.",
    });
  }
});

export default router;