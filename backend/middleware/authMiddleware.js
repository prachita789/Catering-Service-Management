import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;

  const match = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return res.status(401).json({
      message: "Authorization denied, no valid token",
    });
  }

  const token = match[1];
  let decoded;

  // 1. Verify JWT
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }

  // 2. Validate decoded user ID
  if (
    typeof decoded.id !== "string" ||
    !/^[0-9a-fA-F]{24}$/.test(decoded.id)
  ) {
    return res.status(401).json({
      message: "Invalid token payload",
    });
  }

  // 3. Find authenticated user
  try {
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "User no longer exists",
      });
    }

    req.user = user;
  } catch (error) {
    console.error("Authentication database error:", error);

    return res.status(500).json({
      message: "Unable to verify user. Please try again.",
    });
  }

  return next();
};


export const admin = (req, res, next) => {
  if (req.user && req.user.role === "admin") return next();
  return res.status(403).json({ message: "Admin access required" });
};

export const customer = (req, res, next) => {
  if (req.user && req.user.role === "customer") return next();

  return res.status(403).json({
    message: "Customer access required",
  });
};