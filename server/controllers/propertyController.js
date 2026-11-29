import { Property, User, Inquiry, Visit } from "../models/index.js";
import { supabase } from "../config/supabase.js";
import mongoose from "mongoose";
import { z } from "zod";

const propertySpecsSchema = z.object({
  tenantPreference: z.enum(["family", "bachelor", "any"]).optional(),
  furnishing: z.enum(["unfurnished", "semi-furnished", "furnished"]).optional(),
  bedrooms: z.coerce.number().int().min(0).optional(),
  bathrooms: z.coerce.number().int().min(0).optional(),
});

const availabilitySchema = z.object({
  availabilityStatus: z.enum(["available", "rented"]),
});

// GET all properties with basic filtering
export const getAllProperties = async (req, res) => {
  try {
    const {
      location,
      type,
      minPrice,
      maxPrice,
      tenantPreference,
      furnishing,
    } = req.query;
    const query = { isApproved: true, availabilityStatus: "available" };

    // 🛡️ Only add filters if the value is NOT an empty string or null
    if (location && location.trim() !== "") {
      const escapedLocation = location
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.location = { $regex: escapedLocation, $options: "i" };
    }
    
    if (type && type !== "") {
      query.propertyType = type;
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice && minPrice !== "") query.price.$gte = Number(minPrice);
      if (maxPrice && maxPrice !== "") query.price.$lte = Number(maxPrice);
    }

    if (tenantPreference === "family" || tenantPreference === "bachelor") {
      query.tenantPreference = { $in: [tenantPreference, "any"] };
    } else if (tenantPreference === "any") {
      query.tenantPreference = "any";
    }

    if (["unfurnished", "semi-furnished", "furnished"].includes(furnishing)) {
      query.furnishing = furnishing;
    }

    const properties = await Property.find(query).sort({ createdAt: -1 });
    res.json(properties);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// POST: Create a new property listing
export const createProperty = async (req, res) => {
  try {
    const { title, description, price, location, propertyType, images } = req.body;

    const parsedSpecs = propertySpecsSchema.safeParse(req.body);
    if (!parsedSpecs.success) {
      return res.status(400).json({
        success: false,
        message: parsedSpecs.error.issues[0]?.message || "Invalid property specifications",
      });
    }

    const newProperty = new Property({
      title,
      description,
      price,
      location,
      propertyType,
      images,
      ...parsedSpecs.data,
      ownerId: req.user.id,
      isApproved: false, // 🛡️ Hardcode this to false so it ignores whatever the frontend sends
    });

    await newProperty.save();
    res.status(201).json({ message: "Property listed! Awaiting admin approval." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// Update an existing property
export const updateProperty = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid property ID" });
    }

    const property = await Property.findById(id);

    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    // Only the owner or admin can update
    if (
      property.ownerId.toString() !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const parsedSpecs = propertySpecsSchema.safeParse(req.body);
    if (!parsedSpecs.success) {
      return res.status(400).json({
        success: false,
        message: parsedSpecs.error.issues[0]?.message || "Invalid property specifications",
      });
    }

    const allowedFields = [
      "title",
      "description",
      "price",
      "location",
      "propertyType",
      "images",
      "tenantPreference",
      "furnishing",
      "bedrooms",
      "bathrooms",
    ];
    const specFields = new Set([
      "tenantPreference",
      "furnishing",
      "bedrooms",
      "bathrooms",
    ]);

    allowedFields.forEach((field) => {
      if (specFields.has(field)) {
        if (parsedSpecs.data[field] !== undefined) {
          property[field] = parsedSpecs.data[field];
        }
      } else if (req.body[field] !== undefined) {
        property[field] = req.body[field];
      }
    });

    // Any owner edit requires fresh admin approval
    if (req.user.role !== "admin") {
      property.isApproved = false;
    }

    await property.save();

    res.status(200).json({
      message: "Property updated successfully",
      property,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update availability status (available / rented) without affecting admin approval
export const updatePropertyAvailability = async (req, res) => {
  try {
    const parsed = availabilitySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid availability status",
      });
    }

    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found",
      });
    }

    if (
      property.ownerId.toString() !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized",
      });
    }

    property.availabilityStatus = parsed.data.availabilityStatus;
    await property.save();

    return res.status(200).json({
      success: true,
      message: `Property marked as ${property.availabilityStatus}`,
      property,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};


export const deleteProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: "Property not found" });

    // 1. Security Check: Only the owner or an admin can delete
    if (property.ownerId.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Unauthorized" });
    }

    // 2. Extract filenames from Supabase URLs to delete from Storage
    // Example URL: .../public/properties/property_images/171000-house.jpg
    const filesToDelete = property.images.map(url => {
      const parts = url.split('/');
      return `property_images/${parts[parts.length - 1]}`;
    });

    if (filesToDelete.length > 0) {
      const { error: storageError } = await supabase.storage
        .from('properties')
        .remove(filesToDelete);
      
      if (storageError) console.error("Supabase cleanup failed:", storageError);
    }

    // 3. Delete from MongoDB
    await Property.findByIdAndDelete(req.params.id);
    
    res.json({ message: "Property and associated images deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get properties belonging to the logged-in owner
export const getMyProperties = async (req, res) => {
  try {
    const properties = await Property.find({ ownerId: req.user.id }).sort({ createdAt: -1 });
    res.json(properties);
  } catch (error) {
    res.status(500).json({ message: "Error fetching your properties", error: error.message });
  }
};

// Get portfolio and operations statistics for the logged-in owner
export const getOwnerStats = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.user.id)) {
      return res.status(400).json({ success: false, message: "Invalid owner ID" });
    }

    const ownerObjectId = new mongoose.Types.ObjectId(req.user.id);
    const properties = await Property.find({ ownerId: ownerObjectId })
      .select("_id isApproved availabilityStatus")
      .lean();

    const totalProperties = properties.length;
    const approvedProperties = properties.filter((p) => p.isApproved === true).length;
    const pendingApprovalProperties = properties.filter((p) => p.isApproved === false).length;
    const availableProperties = properties.filter((p) => p.availabilityStatus === "available").length;
    const rentedProperties = properties.filter((p) => p.availabilityStatus === "rented").length;

    const propertyIds = properties.map((p) => p._id);

    const [totalInquiries, pendingInquiries, scheduledVisits] = await Promise.all([
      Inquiry.countDocuments({ propertyId: { $in: propertyIds } }),
      Inquiry.countDocuments({ propertyId: { $in: propertyIds }, status: "pending" }),
      Visit.countDocuments({
        ownerId: ownerObjectId,
        status: { $in: ["pending", "confirmed", "rescheduled"] },
      }),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalProperties,
        approvedProperties,
        pendingApprovalProperties,
        availableProperties,
        rentedProperties,
        totalInquiries,
        pendingInquiries,
        scheduledVisits,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Get a single property for the Details page
export const getPropertyById = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id).populate("ownerId", "name email phone");
    if (!property) return res.status(404).json({ message: "Property not found" });

    const isOwner = Boolean(
      req.user && property.ownerId && property.ownerId._id.toString() === req.user.id
    );
    const isAdmin = Boolean(req.user && req.user.role === "admin");

    if (!property.isApproved && !isOwner && !isAdmin) {
      return res.status(404).json({ message: "Property not found" });
    }

    let canViewContact = isOwner || isAdmin;
    if (!canViewContact && req.user && req.user.role === "tenant") {
      const acceptedInquiry = await Inquiry.exists({
        userId: req.user.id,
        propertyId: property._id,
        status: "accepted",
      });
      canViewContact = Boolean(acceptedInquiry);
    }

    const propObj = property.toObject();
    if (!canViewContact && propObj.ownerId) {
      propObj.ownerId = { _id: propObj.ownerId._id, name: propObj.ownerId.name };
    }

    res.json({ ...propObj, canViewContact });
  } catch (error) {
    res.status(500).json({ message: "Error fetching property details", error: error.message });
  }
};

// Toggle Favorite: Add or Remove property from user's list
export const toggleFavorite = async (req, res) => {
  try {
    const userId = req.user.id;
    const { propertyId } = req.params;

    if (!mongoose.isValidObjectId(propertyId)) {
      return res.status(400).json({
        message: "Invalid property ID"
      });
    }

    const property = await Property.findById(propertyId);

    if (!property) {
      return res.status(404).json({
        message: "Property not found"
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const alreadyFavorite = user.favorites.some(
      id => id.toString() === propertyId
    );

    if (alreadyFavorite) {
      user.favorites = user.favorites.filter(
        id => id.toString() !== propertyId
      );
    } else {
      user.favorites.push(propertyId);
    }

    await user.save();

    res.status(200).json({
      message: alreadyFavorite
        ? "Removed from favorites"
        : "Added to favorites",
      isFavorite: !alreadyFavorite
    });

  } catch (error) {
    console.error("Toggle favorite error:", error);
    res.status(500).json({
      message: "Failed to update favorites"
    });
  }
};

// Get User's Favorites with full property details
export const getMyFavorites = async (req, res) => {
  try {
    // This was also failing due to the missing import
    const user = await User.findById(req.user.id).populate("favorites");
    if (!user) return res.status(404).json({ message: "User not found" });
    
    res.json(user.favorites || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};