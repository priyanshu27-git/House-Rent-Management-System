import jwt from "jsonwebtoken";
import crypto from "crypto";
import { JWT_SECRET } from "../config/jwt.js";

/*
 * Middleware to verify the JWT token from the headers.
 * Matches the logic in your AuthContext.jsx useEffect and login functions.
 */

export const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    // Attach user data to request object
    req.user = decoded; 
    next();
  } catch (error) {
  console.error("JWT Error Name:", error.name);
  console.error("JWT Error Message:", error.message);

  return res.status(401).json({
    message: "Invalid token"
  });
}
};

/**
 * Optional authentication middleware for public endpoints that enrich or gate
 * fields when a valid JWT is present, without blocking anonymous/expired tokens.
 */
export const optionalAuthenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
  } catch (error) {
    req.user = undefined;
  }

  return next();
};

/**
 * Middleware to restrict access based on user role.
 * Works with your ProtectedRoute logic in App.jsx.
 */
export const authorize = (roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Unauthorized access" });
    }
    next();
  };
};