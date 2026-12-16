import express from "express";
import User from "../models/User.js";
import jwt from "jsonwebtoken";
import { protect } from "../middleware/authMiddleware.js";
import { rateLimit } from "express-rate-limit";

const router = express.Router();

// Limit repeated registration requests
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many registration attempts. Please try again later.",
  },
});

// Limit repeated login requests
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many login attempts. Please try again in 15 minutes.",
  },
});

// Limit repeated profile update requests
const profileLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many profile update requests. Please try again later.",
  },
});

const generateToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "7d" });

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = (email) =>
  typeof email === "string"
    ? email.trim().toLowerCase()
    : "";

// Validate full name
function validateName(name) {
  if (typeof name !== "string" || !name.trim()) {
    return "Full name is required.";
  }

  if (name.trim().length > 100) {
    return "Full name cannot exceed 100 characters.";
  }

  return null;
}

// Validate newly created passwords
function validatePassword(password) {
  if (typeof password !== "string") {
    return "Password is required.";
  }

  if ([...password].length < 15) {
    return "Password must contain at least 15 characters.";
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    return "Password cannot exceed 72 UTF-8 bytes.";
  }

  return null;
}

// POST /api/users/register
router.post("/register", registerLimiter, async (req, res) => {
  try {
    const { name, email, password } = req.body ?? {};

    const nameError = validateName(name);

    if (nameError) {
      return res.status(400).json({ message: nameError });
    }

    const normalizedEmail = normalizeEmail(email);

    if (
      normalizedEmail.length > 254 ||
      !EMAIL_PATTERN.test(normalizedEmail)
    ) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    const passwordError = validatePassword(password);

    if (passwordError) {
      return res.status(400).json({
        message: passwordError,
      });
    }

    const userExists = await User.findOne({
      email: normalizedEmail,
    });

    if (userExists) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role),
    });
  } catch (error) {
    // Handle simultaneous duplicate registration requests
    if (error.code === 11000) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    console.error("Registration failed:", error.name);

    res.status(500).json({
      message: "Unable to register. Please try again.",
    });
  }
});

// POST /api/users/login
router.post("/login", loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    const normalizedEmail = normalizeEmail(email);

    if (
      !normalizedEmail ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role),
    });
  } catch (error) {
    console.error("Login failed:", error.name);

    res.status(500).json({
      message: "Unable to log in. Please try again.",
    });
  }
});

// GET /api/users/me
// Validate session and return current authenticated user
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    _id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
  });
});

// PUT /api/users/profile
router.put("/profile", protect, profileLimiter, async (req, res) => {
  try {
    const { name, currentPassword, newPassword } = req.body ?? {};

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Validate and update name
    if (name !== undefined) {
      const nameError = validateName(name);

      if (nameError) {
        return res.status(400).json({
          message: nameError,
        });
      }

      user.name = name.trim();
    }

    // Validate and update password
    if (newPassword !== undefined) {
      if (
        typeof currentPassword !== "string" ||
        !currentPassword
      ) {
        return res.status(400).json({
          message: "Current password is required.",
        });
      }

      const passwordError = validatePassword(newPassword);

      if (passwordError) {
        return res.status(400).json({
          message: passwordError,
        });
      }

      const isMatch = await user.matchPassword(currentPassword);

      if (!isMatch) {
        return res.status(400).json({
          message: "Current password is incorrect",
        });
      }

      user.password = newPassword;
    }

    if (name === undefined && newPassword === undefined) {
      return res.status(400).json({
        message: "No profile changes provided.",
      });
    }

    const updated = await user.save();

    res.json({
      _id: updated._id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
    });
  } catch (error) {
    console.error("Profile update failed:", error.name);

    res.status(500).json({
      message: "Unable to update profile. Please try again.",
    });
  }
});
export default router;