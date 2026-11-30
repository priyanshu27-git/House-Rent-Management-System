import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Visit, Property } from "../models/index.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validateObjectId } from "../middleware/validateObjectId.js";

const router = express.Router();

const TIME_SLOTS = [
  "Morning (10 AM - 12 PM)",
  "Afternoon (12 PM - 4 PM)",
  "Evening (4 PM - 7 PM)",
];

const getStartOfTodayUTC = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return new Date(`${yyyy}-${mm}-${dd}T00:00:00.000Z`);
};

const createVisitSchema = z.object({
  propertyId: z.string().min(1, "Property ID is required"),
  requestedDate: z.string().min(1, "Requested date is required"),
  timeSlot: z.enum(TIME_SLOTS),
});

const updateVisitSchema = z.object({
  status: z.enum(["confirmed", "rescheduled", "rejected", "completed"]),
  proposedDate: z.string().optional(),
  proposedTimeSlot: z.enum(TIME_SLOTS).optional(),
  ownerNote: z.string().trim().max(500).optional(),
});

const respondVisitSchema = z.object({
  action: z.enum(["accept", "decline"]),
});

// Tenant requests a property visit
router.post("/", authenticate, authorize(["tenant"]), async (req, res) => {
  try {
    const parsed = createVisitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid visit request data",
      });
    }

    const { propertyId, requestedDate, timeSlot } = parsed.data;

    if (!mongoose.isValidObjectId(propertyId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid property ID",
      });
    }

    const parsedDate = new Date(requestedDate);
    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.getTime() < getStartOfTodayUTC().getTime()
    ) {
      return res.status(400).json({
        success: false,
        message: "Requested date must be valid and cannot be in the past",
      });
    }

    const property = await Property.findById(propertyId);
    if (!property || !property.isApproved) {
      return res.status(404).json({
        success: false,
        message: "Property not found",
      });
    }

    if (property.availabilityStatus !== "available") {
      return res.status(400).json({
        success: false,
        message: "This property is currently not available for visits",
      });
    }

    if (property.ownerId.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot request a visit for your own property",
      });
    }

    const existing = await Visit.findOne({
      tenantId: req.user.id,
      propertyId,
      status: { $in: ["pending", "confirmed", "rescheduled"] },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message:
          "You already have an active visit scheduled or pending for this property",
      });
    }

    const visit = new Visit({
      propertyId,
      tenantId: req.user.id,
      ownerId: property.ownerId,
      requestedDate: parsedDate,
      timeSlot,
      status: "pending",
    });

    await visit.save();
    return res.status(201).json({
      success: true,
      message: "Visit request sent successfully",
      visit,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Role-based visit feed
router.get("/my", authenticate, async (req, res) => {
  try {
    let visits;

    if (req.user.role === "tenant") {
      visits = await Visit.find({ tenantId: req.user.id })
        .populate("propertyId", "title location price")
        .populate("ownerId", "name")
        .sort({ requestedDate: 1, createdAt: -1 });
    } else if (req.user.role === "owner") {
      visits = await Visit.find({ ownerId: req.user.id })
        .populate("propertyId", "title location")
        .populate("tenantId", "name email phone")
        .sort({ requestedDate: 1, createdAt: -1 });
    } else if (req.user.role === "admin") {
      visits = await Visit.find()
        .populate("propertyId", "title location")
        .populate("tenantId", "name")
        .populate("ownerId", "name")
        .sort({ createdAt: -1 })
        .limit(100);
    } else {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    return res.status(200).json({ success: true, visits });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Owner confirms, reschedules, rejects, or completes a visit
router.patch(
  "/:id",
  authenticate,
  authorize(["owner", "admin"]),
  validateObjectId("id"),
  async (req, res) => {
    try {
      const parsed = updateVisitSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: parsed.error.issues[0]?.message || "Invalid visit update data",
        });
      }

      const { status, proposedDate, proposedTimeSlot, ownerNote } = parsed.data;

      const visit = await Visit.findById(req.params.id);
      if (!visit) {
        return res.status(404).json({
          success: false,
          message: "Visit not found",
        });
      }

      if (
        visit.ownerId.toString() !== req.user.id &&
        req.user.role !== "admin"
      ) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized to update this visit",
        });
      }

      if (status === "rescheduled") {
        if (!proposedDate || !proposedTimeSlot) {
          return res.status(400).json({
            success: false,
            message:
              "Proposed date and time slot are required when rescheduling",
          });
        }

        const parsedProposedDate = new Date(proposedDate);
        if (
          Number.isNaN(parsedProposedDate.getTime()) ||
          parsedProposedDate.getTime() < getStartOfTodayUTC().getTime()
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Proposed date must be valid and cannot be in the past",
          });
        }

        visit.proposedDate = parsedProposedDate;
        visit.proposedTimeSlot = proposedTimeSlot;
      }

      if (status === "confirmed") {
        const dayStart = new Date(visit.requestedDate);
        dayStart.setUTCHours(0, 0, 0, 0);
        const dayEnd = new Date(visit.requestedDate);
        dayEnd.setUTCHours(23, 59, 59, 999);

        const conflict = await Visit.findOne({
          ownerId: visit.ownerId,
          _id: { $ne: visit._id },
          status: "confirmed",
          timeSlot: visit.timeSlot,
          requestedDate: { $gte: dayStart, $lte: dayEnd },
        });

        if (conflict) {
          return res.status(409).json({
            success: false,
            message:
              "You already have a confirmed visit in this time slot on that date",
          });
        }
      }

      visit.status = status;
      if (ownerNote !== undefined) {
        visit.ownerNote = ownerNote;
      }

      await visit.save();
      return res.status(200).json({
        success: true,
        message: `Visit ${status}`,
        visit,
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
);

// Tenant accepts or declines a rescheduled slot
router.patch(
  "/:id/respond",
  authenticate,
  authorize(["tenant"]),
  validateObjectId("id"),
  async (req, res) => {
    try {
      const parsed = respondVisitSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: parsed.error.issues[0]?.message || "Invalid action",
        });
      }

      const visit = await Visit.findById(req.params.id);
      if (!visit) {
        return res.status(404).json({
          success: false,
          message: "Visit not found",
        });
      }

      if (visit.tenantId.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized to respond to this visit",
        });
      }

      if (visit.status !== "rescheduled") {
        return res.status(400).json({
          success: false,
          message: "Only rescheduled visits can be responded to",
        });
      }

      const { action } = parsed.data;
      if (action === "accept") {
        visit.requestedDate = visit.proposedDate;
        visit.timeSlot = visit.proposedTimeSlot;
        visit.proposedDate = undefined;
        visit.proposedTimeSlot = undefined;
        visit.status = "confirmed";
      } else {
        visit.status = "rejected";
      }

      await visit.save();
      return res.status(200).json({
        success: true,
        message:
          action === "accept"
            ? "Rescheduled visit confirmed"
            : "Rescheduled visit declined",
        visit,
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
);

// Tenant cancels a pending or rescheduled visit
router.patch(
  "/:id/cancel",
  authenticate,
  authorize(["tenant"]),
  validateObjectId("id"),
  async (req, res) => {
    try {
      const visit = await Visit.findById(req.params.id);
      if (!visit) {
        return res.status(404).json({
          success: false,
          message: "Visit not found",
        });
      }

      if (visit.tenantId.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized to cancel this visit",
        });
      }

      if (!["pending", "rescheduled"].includes(visit.status)) {
        return res.status(400).json({
          success: false,
          message: "Only pending or rescheduled visits can be cancelled",
        });
      }

      visit.status = "cancelled";
      await visit.save();

      return res.status(200).json({
        success: true,
        message: "Visit cancelled",
        visit,
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
);

export default router;
