import express from "express";
import * as propertyController from "../controllers/propertyController.js";
import { authenticate, authorize, optionalAuthenticate } from "../middleware/auth.js";
import { validateObjectId } from "../middleware/validateObjectId.js";

const router = express.Router();

// 1. Public route to view properties
router.get("/", propertyController.getAllProperties);

// Home route
router.get("/home", propertyController.getAllProperties);
  
// 2. Specific routes for Owner's listings & stats (MUST be above /:id)
router.get("/my-listings", authenticate, propertyController.getMyProperties);
router.get(
  "/owner/stats",
  authenticate,
  authorize(["owner", "admin"]),
  propertyController.getOwnerStats
);

// Update property availability status without resetting approval
router.patch(
  "/:id/availability",
  authenticate,
  authorize(["owner", "admin"]),
  validateObjectId("id"),
  propertyController.updatePropertyAvailability
);

// Update property
router.put("/:id", authenticate, validateObjectId("id"), propertyController.updateProperty);

// 3. Get single property by ID
router.get("/:id", optionalAuthenticate, validateObjectId("id"), propertyController.getPropertyById);

// 4. Protected route to add properties
router.post(
  "/", 
  authenticate, 
  authorize(["owner", "admin"]), 
  propertyController.createProperty
);

// 5. Delete property (Includes Supabase cleanup)
router.delete("/:id", authenticate, validateObjectId("id"), propertyController.deleteProperty);

export default router;