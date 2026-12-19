import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import menuRoutes from "./routes/menuRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";



dotenv.config();

const app = express();

// Trust the reverse proxy when running on Render
if (process.env.RENDER === "true") {
  app.set("trust proxy", 1);
}

// Allowed frontend origins
const allowedOrigins = [
  ...(process.env.NODE_ENV !== "production"
    ? [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
      ]
    : []),
  process.env.CLIENT_URL?.trim().replace(/\/+$/, ""),
].filter(Boolean);

// Middleware
app.use(cors({
  origin: allowedOrigins,
}));

app.use(express.json());


// Routes
app.use("/api/menus", menuRoutes);
app.use("/api/users", userRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);

// Deployment health check
app.get("/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
  });
});

// Default route
app.get("/", (req, res) => {
  res.send("🍽️ Catering Service API is running 🚀");
});

// Start server after connecting to MongoDB
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
      throw new Error("Required environment variables are missing.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("✅ MongoDB Connected");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("❌ Server startup failed:", error.name);
    process.exit(1);
  }
}

startServer();

