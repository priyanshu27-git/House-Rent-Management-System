import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import dotenv from "dotenv";
import mongoose from "mongoose";

import authRoutes from "./routes/auth.js";
import propertyRoutes from "./routes/properties.js";
import inquiryRoutes from "./routes/inquiries.js";
import visitRoutes from "./routes/visits.js";
import favoriteRoutes from "./routes/favourite.js";
import adminRoutes from "./routes/admin.js";
import complaintRoutes from "./routes/complaints.js";

import { initDB } from "./db.js";
import { seedDB } from "./utils/seed.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function createApp() {
  const app = express();

  // CORS configuration
  const normalizeOrigin = (url) => url?.trim().replace(/\/+$/, "");
  const envOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
  const allowedOrigins = [...new Set([...envOrigins, "http://localhost:5173"])];

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Root & Health check
  app.get("/", (req, res) => {
    res.status(200).json({
      success: true,
      message: "HouseHunt API is running",
      health: "/health",
    });
  });

  app.get("/health", (req, res) => {
    res.status(200).json({
      success: true,
      message: "HouseHunt Backend is running",
    });
  });

  // API Routes
  app.use("/api/auth", authRoutes);
  app.use("/api/properties", propertyRoutes);
  app.use("/api/inquiries", inquiryRoutes);
  app.use("/api/visits", visitRoutes);
  app.use("/api/favorites", favoriteRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/complaints", complaintRoutes);

  // Serve uploaded images
  app.use("/uploads", express.static(path.join(__dirname, "uploads")));

  // Vite middleware ONLY for local development
  if (
    process.env.NODE_ENV !== "production" &&
    process.env.NODE_ENV !== "test"
  ) {
    const { createServer: createViteServer } = await import("vite");

    const vite = await createViteServer({
      root: path.resolve(__dirname, "../client/my-react-app"),
      configFile: path.resolve(
        __dirname,
        "../client/my-react-app/vite.config.js"
      ),
      server: {
        middlewareMode: true,
      },
      appType: "spa",
    });

    app.use(vite.middlewares);
  }

  // Handle unknown API routes
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  return app;
}

export async function startServer() {
  const app = await createApp();
  const PORT = process.env.PORT || 3000;

  // Initialize database before accepting requests
  await initDB();
  if (mongoose.connection.readyState === 1) {
    await seedDB();
  }

  return app.listen(PORT, "0.0.0.0", () => {
    console.log(`HouseHunt Backend running on port ${PORT}`);
  });
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun && process.env.NODE_ENV !== "test") {
  startServer().catch((error) => {
    console.error("Server startup failed:", error);
    process.exit(1);
  });
}
