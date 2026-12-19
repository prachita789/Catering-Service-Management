import express from "express";
import Booking from "../models/Booking.js";
import Menu from "../models/Menu.js";
import { protect, customer } from "../middleware/authMiddleware.js";

const router = express.Router();

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const PHONE_PATTERN = /^[6-9]\d{9}$/;

// Booking and cancellation policies
const MIN_ADVANCE_DAYS = 3;
const CANCEL_WINDOW_HOURS = 48;

const MIN_ADVANCE_MESSAGE =
  `Bookings need at least ${MIN_ADVANCE_DAYS} days' notice.`;

// Get the current calendar date in IST
function getTodayIST() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === "year").value;
  const month = parts.find((p) => p.type === "month").value;
  const day = parts.find((p) => p.type === "day").value;

  return `${year}-${month}-${day}`;
}

// Validate event calendar date
function isValidEventDay(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

// Get the earliest permitted event date in IST
function getEarliestEventDay() {
  const date = new Date(`${getTodayIST()}T00:00:00Z`);

  date.setUTCDate(date.getUTCDate() + MIN_ADVANCE_DAYS);

  return date.toISOString().slice(0, 10);
}

// Calculate event start, including legacy bookings
function getEventStart(booking) {
  if (!isValidEventDay(booking.eventDay)) {
    return null;
  }

  // Legacy bookings without timings use midnight IST
  const time = booking.eventStartTime || "00:00";

  if (typeof time !== "string" || !TIME_PATTERN.test(time)) {
    return null;
  }

  const start = new Date(
    `${booking.eventDay}T${time}:00+05:30`
  );

  return Number.isNaN(start.getTime()) ? null : start;
}

// Determine customer cancellation eligibility
function getCancelInfo(booking, now = new Date()) {
  const start = getEventStart(booking);

  if (!start) {
    return {
      canCancel: false,
      cancelDeadline: null,
    };
  }

  if (booking.status === "pending") {
    return {
      canCancel: now < start,
      cancelDeadline: start,
    };
  }

  if (booking.status === "confirmed") {
    const deadline = new Date(
      start.getTime() -
      CANCEL_WINDOW_HOURS * 60 * 60 * 1000
    );

    return {
      canCancel: now <= deadline,
      cancelDeadline: deadline,
    };
  }

  return {
    canCancel: false,
    cancelDeadline: null,
  };
}

// GET all bookings for logged-in user
router.get("/", protect, customer, async (req, res) => {
  try {
    const bookings = await Booking.find({
      user: req.user._id,
    })
      .populate("menuIds")
      .lean();

    const now = new Date();

    res.json(
      bookings.map((booking) => ({
        ...booking,
        ...getCancelInfo(booking, now),
      }))
    );
  } catch (error) {
    console.error("Fetching bookings failed:", error);

    return res.status(500).json({
      message: "Unable to fetch bookings. Please try again.",
    });
  }
});

// GET: Check availability for a selected event date
router.get("/availability", protect, customer, async (req, res) => {
  try {
    const { date } = req.query;

    if (!isValidEventDay(date)) {
      return res.status(400).json({
        message: "Please provide a valid event date.",
      });
    }
    const earliestEventDay = getEarliestEventDay();

    if (date < earliestEventDay) {
      return res.status(200).json({
        eventDay: date,
        available: false,
        reason: "insufficient_notice",
        earliestEventDay,
        message: MIN_ADVANCE_MESSAGE,
      });
    }
    const reserved = await Booking.exists({
      eventDay: date,
      status: "confirmed",
    });

    return res.json({
      eventDay: date,
      available: !reserved,
      reason: reserved ? "reserved" : null,
      earliestEventDay,
      message: reserved
        ? "This date is already booked. Please choose another date."
        : "This date is available for booking requests.",
    });
  } catch (error) {
    console.error("Checking booking availability failed:", error);

    return res.status(500).json({
      message: "Unable to check date availability. Please try again.",
    });
  }
});

// POST: Create new booking
router.post("/", protect, customer, async (req, res) => {
  try {
    const {
      fullName,
      phone,
      eventType,
      eventDate,
      eventStartTime,
      eventEndTime,
      foodServiceTime,
      venue,
      guests,
      notes,
      menuIds,
    } = req.body || {};

    const MIN_GUESTS = 10;
    const MAX_GUESTS = 1000;

    // 1. Validate full name
    if (typeof fullName !== "string" || !fullName.trim()) {
      return res.status(400).json({
        message: "Full name is required.",
      });
    }

    // Validate customer phone number
    if (
      typeof phone !== "string" ||
      !PHONE_PATTERN.test(phone.trim())
    ) {
      return res.status(400).json({
        message: "Please enter a valid 10-digit Indian mobile number.",
      });
    }

    // 2. Validate event type
    const allowedEventTypes = [
      "Wedding",
      "Birthday",
      "Corporate",
      "Outdoor",
      "Other",
    ];

    if (!allowedEventTypes.includes(eventType)) {
      return res.status(400).json({
        message: "Please select a valid event type.",
      });
    }

    // 3. Validate venue
    if (typeof venue !== "string" || !venue.trim()) {
      return res.status(400).json({
        message: "Event venue is required.",
      });
    }

    // 4. Validate guest count
    if (
      !Number.isInteger(guests) ||
      guests < MIN_GUESTS ||
      guests > MAX_GUESTS
    ) {
      return res.status(400).json({
        message: `Guests must be a whole number between ${MIN_GUESTS} and ${MAX_GUESTS}.`,
      });
    }

    // 5. Validate event date
    if (!isValidEventDay(eventDate)) {
      return res.status(400).json({
        message: "Please enter a valid event date in YYYY-MM-DD format.",
      });
    }

    const earliestEventDay = getEarliestEventDay();

    if (eventDate < earliestEventDay) {
      return res.status(400).json({
        reason: "insufficient_notice",
        earliestEventDay,
        message: MIN_ADVANCE_MESSAGE,
      });
    }

    const parsedEventDate = new Date(`${eventDate}T00:00:00+05:30`);

    // Validate event timing format
    const eventTimes = [
      eventStartTime,
      eventEndTime,
      foodServiceTime,
    ];

    if (
      !eventTimes.every(
        (time) =>
          typeof time === "string" &&
          TIME_PATTERN.test(time)
      )
    ) {
      return res.status(400).json({
        message: "Please provide valid event and food service timings.",
      });
    }

    // Validate event duration
    if (eventEndTime <= eventStartTime) {
      return res.status(400).json({
        message: "Event end time must be after the start time.",
      });
    }

    // Validate food service timing
    if (
      foodServiceTime < eventStartTime ||
      foodServiceTime >= eventEndTime
    ) {
      return res.status(400).json({
        message: "Food service time must be during the event.",
      });
    }

    // Check whether the event date is already reserved
    const reserved = await Booking.exists({
      eventDay: eventDate,
      status: "confirmed",
    });

    if (reserved) {
      return res.status(409).json({
        message: "This date is already booked. Please choose another date.",
      });
    }

    // 6. Validate selected menu IDs
    if (!Array.isArray(menuIds) || menuIds.length === 0) {
      return res.status(400).json({
        message: "Please select at least one dish.",
      });
    }

    const validIds = menuIds.every(
      (id) => typeof id === "string" && /^[0-9a-fA-F]{24}$/.test(id)
    );

    if (!validIds) {
      return res.status(400).json({
        message: "One or more dish IDs are invalid.",
      });
    }

    // 7. Remove duplicate IDs
    const uniqueIds = [...new Set(menuIds.map((id) => id.toLowerCase()))];

    // 8. Check dish existence and availability
    const menus = await Menu.find({
      _id: { $in: uniqueIds },
      isAvailable: true,
    });

    if (menus.length !== uniqueIds.length) {
      return res.status(400).json({
        message: "One or more dishes are invalid or unavailable.",
      });
    }

    // 9. Validate optional notes
    if (notes !== undefined && typeof notes !== "string") {
      return res.status(400).json({
        message: "Additional notes must be text.",
      });
    }

    // 10. Capture selected dish details
    const menuSnapshot = menus.map((item) => ({
      menuId: item._id,
      title: item.title,
      price: item.price,
    }));

    // Calculate price using the captured prices
    const menuTotal = menuSnapshot.reduce((sum, item) => sum + item.price, 0);

    const totalPrice = menuTotal * guests;

    // 11. Create booking
    const booking = new Booking({
      user: req.user._id,
      fullName: fullName.trim(),
      phone: phone.trim(),
      eventType,
      eventDate: parsedEventDate,
      eventDay: eventDate,
      timezone: "Asia/Kolkata",
      eventStartTime,
      eventEndTime,
      foodServiceTime,
      venue: venue.trim(),
      guests,
      notes: notes?.trim() || "",
      menuIds: uniqueIds,
      menuSnapshot,
      totalPrice,
    });
    await booking.save();

    res.status(201).json({
      message: "Booking request submitted successfully.",
      booking,
    });

  } catch (error) {
    console.error("Booking creation failed:", error);

    res.status(500).json({
      message: "Unable to create booking. Please try again.",
    });
  }
});


// DELETE: Cancel booking
router.delete("/:id", protect, customer, async (req, res) => {
  try {
    const { id } = req.params;

    // Validate booking ID
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        message: "Invalid booking ID.",
      });
    }

    // Find only the authenticated customer's booking
    const existingBooking = await Booking.findOne({
      _id: id,
      user: req.user._id,
    }).lean();

    if (!existingBooking) {
      return res.status(404).json({
        message: "Booking not found.",
      });
    }

    // Completed and cancelled bookings cannot be cancelled
    if (
      !["pending", "confirmed"].includes(existingBooking.status)
    ) {
      return res.status(409).json({
        message: "This booking cannot be cancelled.",
      });
    }

    // Enforce customer cancellation policy
    const { canCancel } = getCancelInfo(existingBooking);

    if (!canCancel) {
      return res.status(403).json({
        message:
          "Online cancellation is closed for this booking. Please contact the caterer.",
      });
    }

    // Cancel atomically only if status and timing still match
    const booking = await Booking.findOneAndUpdate(
      {
        _id: id,
        user: req.user._id,
        status: existingBooking.status,
        eventDay: existingBooking.eventDay ?? null,
        eventStartTime: existingBooking.eventStartTime ?? null,
      },
      {
        $set: {
          status: "cancelled",
          cancelledBy: "customer",
          cancelReason: "Cancelled by customer.",
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!booking) {
      return res.status(409).json({
        message: "Booking has changed. Refresh and try again.",
      });
    }

    res.json({
      message: "Booking cancelled successfully!",
      booking,
    });

  } catch (error) {
    console.error("Booking cancellation failed:", error);

    res.status(500).json({
      message: "Unable to cancel booking.",
    });
  }
});


export default router;