import express from "express";
import Menu from "../models/Menu.js";
import { protect, admin } from "../middleware/authMiddleware.js";

const router = express.Router();


const allowedFields = [
  "title",
  "category",
  "eventType",
  "description",
  "price",
  "image",
  "dietaryType",
  "isFeatured",
  "isAvailable",
];

const getMenuData = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Invalid request body.");
  }

  const data = {};

  for (const field of allowedFields) {
    if (Object.hasOwn(body, field)) {
      data[field] = body[field];
    }
  }

  // Validate boolean fields
  for (const field of ["isFeatured", "isAvailable"]) {
    if (
      Object.hasOwn(data, field) &&
      typeof data[field] !== "boolean"
    ) {
      throw new Error(`${field} must be a boolean.`);
    }
  }

  // Validate dietary classification
  const dietaryTypes = [
    "Vegetarian",
    "Non-Vegetarian",
    "Vegan",
    "Eggetarian",
    "Unknown",
  ];

  if (
    Object.hasOwn(data, "dietaryType") &&
    !dietaryTypes.includes(data.dietaryType)
  ) {
    throw new Error("Invalid dietary type.");
  }

  return data;
};



// GET menus with optional filters (public)
router.get("/", async (req, res) => {
  try {
    const { featured, available } = req.query;

    const filter = { isAvailable: true };

    // Validate query parameters
    if (featured !== undefined && featured !== "true") {
      return res.status(400).json({
        message: "Invalid featured filter.",
      });
    }

    if (available !== undefined && available !== "true") {
      return res.status(400).json({
        message: "Invalid available filter.",
      });
    }

    // Filter available dishes
    if (available === "true") {
      filter.isAvailable = true;
    }

    // Featured dishes must also be available
    if (featured === "true") {
      filter.isFeatured = true;
      filter.isAvailable = true;
    }

    const menus = await Menu.find(filter);

    res.status(200).json(menus);

  } catch (err) {
    console.error("Error fetching menus:", err);

    res.status(500).json({
      message: "Failed to fetch menu items.",
    });
  }
});

// GET all menu items (admin only)
router.get("/all", protect, admin, async (req, res) => {
  try {
    const menus = await Menu.find({});

    res.status(200).json(menus);
  } catch (err) {
    console.error("Error fetching all menus:", err);

    res.status(500).json({
      message: "Failed to fetch menu items.",
    });
  }
});

// POST new menu item (admin only)
router.post("/", protect, admin, async (req, res) => {
  try {
    const menuData = getMenuData(req.body);

    const menu = new Menu(menuData);

    const saved = await menu.save();

    res.status(201).json(saved);

  } catch (err) {
    res.status(400).json({
      message: err.message,
    });
  }
});



// PUT update menu item (admin only)
router.put("/:id", protect, admin, async (req, res) => {
  try {
    const menuData = getMenuData(req.body);

    if (Object.keys(menuData).length === 0) {
      return res.status(400).json({
        message: "No valid fields provided for update.",
      });
    }

    const menu = await Menu.findByIdAndUpdate(
      req.params.id,
      { $set: menuData },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!menu) {
      return res.status(404).json({
        message: "Menu item not found.",
      });
    }

    res.status(200).json(menu);

  } catch (err) {
    res.status(400).json({
      message: err.message,
    });
  }
});

export default router;