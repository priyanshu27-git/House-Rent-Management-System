import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Inquiry, Property } from "../models/index.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validateObjectId } from "../middleware/validateObjectId.js";

const router = express.Router();

const createInquirySchema = z.object({
  propertyId: z.string().min(1, "Property ID is required"),
  tenantType: z.enum(["family", "bachelor"]).default("family"),
  occupantsCount: z.coerce.number().int().min(1).max(20).default(1),
  moveInDate: z.string().min(1, "Move-in date is required"),
  occupation: z.string().trim().max(100).optional().default(""),
  message: z
    .string()
    .trim()
    .min(5, "Message must be at least 5 characters")
    .max(1000, "Message cannot exceed 1000 characters"),
});

const updateInquirySchema = z.object({
  status: z.enum(["accepted", "rejected", "closed"]),
  ownerNote: z.string().trim().max(500).optional(),
});

router.post("/", authenticate, authorize(["tenant"]), async (req, res) => {
  try {
    const parsed = createInquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid inquiry data",
      });
    }

    const {
      propertyId,
      tenantType,
      occupantsCount,
      moveInDate,
      occupation,
      message,
    } = parsed.data;

    if (!mongoose.isValidObjectId(propertyId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid property ID",
      });
    }

    const parsedMoveInDate = new Date(moveInDate);
    if (Number.isNaN(parsedMoveInDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid move-in date",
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
        message: "This property is currently not available for rent",
      });
    }

    if (property.ownerId.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot inquire on your own property",
      });
    }

    const existing = await Inquiry.findOne({
      userId: req.user.id,
      propertyId,
      status: { $in: ["pending", "accepted"] },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "You already have an active inquiry for this property",
      });
    }

    const inquiry = new Inquiry({
      userId: req.user.id,
      propertyId,
      tenantType,
      occupantsCount,
      moveInDate: parsedMoveInDate,
      occupation,
      message,
      status: "pending",
    });

    await inquiry.save();
    return res.status(201).json({
      success: true,
      message: "Inquiry sent successfully",
      inquiry,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/my", authenticate, async (req, res) => {
  try {
    if (req.user.role === "tenant") {
      const inquiries = await Inquiry.find({ userId: req.user.id })
        .populate({
          path: "propertyId",
          select: "title location price availabilityStatus ownerId",
          populate: { path: "ownerId", select: "name email phone" },
        })
        .sort({ createdAt: -1 });

      return res.json(
        inquiries.map((i) => {
          const iObj = i.toObject();
          const isAccepted = iObj.status === "accepted";
          const ownerData = iObj.propertyId?.ownerId;

          const ownerName = ownerData?.name || null;
          const ownerEmail = isAccepted ? ownerData?.email || null : null;
          const ownerPhone = isAccepted ? ownerData?.phone || null : null;

          // Also strip nested owner contact info when inquiry is not accepted
          if (!isAccepted && iObj.propertyId?.ownerId) {
            iObj.propertyId.ownerId = {
              _id: ownerData._id,
              name: ownerData.name,
            };
          }

          return {
            ...iObj,
            id: iObj._id,
            propertyTitle: iObj.propertyId?.title,
            propertyLocation: iObj.propertyId?.location,
            propertyPrice: iObj.propertyId?.price,
            propertyAvailabilityStatus: iObj.propertyId?.availabilityStatus,
            ownerName,
            ownerEmail,
            ownerPhone,
          };
        })
      );
    }

    if (req.user.role === "owner") {
      const myProperties = await Property.find({ ownerId: req.user.id }).select("_id");
      const propertyIds = myProperties.map((p) => p._id);

      const inquiries = await Inquiry.find({ propertyId: { $in: propertyIds } })
        .populate("userId", "name email phone")
        .populate("propertyId", "title location price")
        .sort({ createdAt: -1 });

      return res.json(
        inquiries.map((i) => {
          const iObj = i.toObject();
          return {
            ...iObj,
            id: iObj._id,
            propertyTitle: iObj.propertyId?.title,
            propertyLocation: iObj.propertyId?.location,
            tenantName: iObj.userId?.name,
            tenantEmail: iObj.userId?.email,
            tenantPhone: iObj.userId?.phone,
          };
        })
      );
    }

    if (req.user.role === "admin") {
      const inquiries = await Inquiry.find()
        .populate("userId", "name email phone")
        .populate("propertyId", "title location price")
        .sort({ createdAt: -1 })
        .limit(100);

      return res.json(
        inquiries.map((i) => {
          const iObj = i.toObject();
          return {
            ...iObj,
            id: iObj._id,
            propertyTitle: iObj.propertyId?.title,
            propertyLocation: iObj.propertyId?.location,
            tenantName: iObj.userId?.name,
            tenantEmail: iObj.userId?.email,
            tenantPhone: iObj.userId?.phone,
          };
        })
      );
    }

    return res.status(403).json({ success: false, message: "Unauthorized" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.patch(
  "/:id",
  authenticate,
  authorize(["owner", "admin"]),
  validateObjectId("id"),
  async (req, res) => {
    try {
      const parsed = updateInquirySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: parsed.error.issues[0]?.message || "Invalid inquiry status update",
        });
      }

      const inquiry = await Inquiry.findById(req.params.id).populate(
        "propertyId",
        "ownerId"
      );

      if (!inquiry) {
        return res.status(404).json({
          success: false,
          message: "Inquiry not found",
        });
      }

      const isAdmin = req.user.role === "admin";
      const isPropertyOwner = Boolean(
        inquiry.propertyId?.ownerId &&
          inquiry.propertyId.ownerId.toString() === req.user.id
      );

      if (!isPropertyOwner && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized to update this inquiry",
        });
      }

      inquiry.status = parsed.data.status;
      if (parsed.data.ownerNote !== undefined) {
        inquiry.ownerNote = parsed.data.ownerNote;
      }

      await inquiry.save();
      return res.status(200).json({
        success: true,
        message: `Inquiry ${inquiry.status}`,
        inquiry,
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
);

// Tenant withdraws/cancels a pending inquiry
router.patch(
  "/:id/cancel",
  authenticate,
  authorize(["tenant"]),
  validateObjectId("id"),
  async (req, res) => {
    try {
      const inquiry = await Inquiry.findById(req.params.id);
      if (!inquiry) {
        return res.status(404).json({
          success: false,
          message: "Inquiry not found",
        });
      }

      const tenantId = (inquiry.tenantId || inquiry.userId)?.toString();
      if (tenantId !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized to withdraw this inquiry",
        });
      }

      if (inquiry.status !== "pending") {
        return res.status(400).json({
          success: false,
          message: "Only pending inquiries can be withdrawn",
        });
      }

      inquiry.status = "closed";
      await inquiry.save();

      return res.status(200).json({
        success: true,
        message: "Inquiry withdrawn",
        inquiry,
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
);

export default router;