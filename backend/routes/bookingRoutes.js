import express from "express";
import Booking from "../models/Booking.js";
import Menu from "../models/Menu.js";
import { protect, customer } from "../middleware/authMiddleware.js";

const router = express.Router();

// GET all bookings for logged-in user
router.get("/", protect, customer, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id }).populate("menuIds");
    res.json(bookings);
  } catch (error) {
    console.error("Fetching bookings failed:", error);

    return res.status(500).json({
      message: "Unable to fetch bookings. Please try again.",
    });
  }
});

// POST: Create new booking
router.post("/", protect, customer, async (req, res) => {
  try {
    const {
      fullName,
      eventType,
      eventDate,
      venue,
      guests,
      notes,
      menuIds,
    } = req.body;

    const MIN_GUESTS = 10;
    const MAX_GUESTS = 1000;

    // 1. Validate full name
    if (typeof fullName !== "string" || !fullName.trim()) {
      return res.status(400).json({
        message: "Full name is required.",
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

    // 5. Validate event date format
    if (
      typeof eventDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)
    ) {
      return res.status(400).json({
        message: "Event date must be in YYYY-MM-DD format.",
      });
    }

    // Reject impossible calendar dates
    const dateCheck = new Date(`${eventDate}T00:00:00Z`);

    if (
      Number.isNaN(dateCheck.getTime()) ||
      dateCheck.toISOString().slice(0, 10) !== eventDate
    ) {
      return res.status(400).json({
        message: "Invalid event date.",
      });
    }

    // Get today's calendar date in India
    const dateParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const year = dateParts.find((p) => p.type === "year").value;
    const month = dateParts.find((p) => p.type === "month").value;
    const day = dateParts.find((p) => p.type === "day").value;

    const todayIST = `${year}-${month}-${day}`;

    if (eventDate <= todayIST) {
      return res.status(400).json({
        message: "Event date must be after today.",
      });
    }

    const parsedEventDate = new Date(`${eventDate}T00:00:00+05:30`);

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
      eventType,
      eventDate: parsedEventDate,
      eventDay: eventDate,
      timezone: "Asia/Kolkata",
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

    // Find and cancel the customer's booking atomically
    const booking = await Booking.findOneAndUpdate(
      {
        _id: id,
        user: req.user._id,
        status: { $in: ["pending", "confirmed"] },
      },
      {
        $set: { status: "cancelled" },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!booking) {
      const existingBooking = await Booking.exists({
        _id: id,
        user: req.user._id,
      });

      if (!existingBooking) {
        return res.status(404).json({
          message: "Booking not found.",
        });
      }

      return res.status(409).json({
        message: "This booking cannot be cancelled.",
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