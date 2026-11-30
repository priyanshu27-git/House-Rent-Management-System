import mongoose from "mongoose";

// --- User Model ---
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String },
  role: { type: String, enum: ['tenant', 'owner', 'admin'], default: 'tenant' },
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: "Property" }],
  createdAt: { type: Date, default: Date.now }
});

export const User = mongoose.model("User", userSchema);

// --- Property Model ---
const propertySchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, "Title is required"],
    trim: true,
  },
  description: {
    type: String,
    required: [true, "Description is required"],
  },
  price: {
    type: Number,
    required: [true, "Price is required"],
  },
  location: {
    type: String,
    required: [true, "Location is required"],
  },
  propertyType: {
    type: String,
    enum: ["Apartment", "House", "Villa", "Studio"],
    default: "Apartment",
  },
  images: [
    {
      type: String, // These will store the Supabase Public URLs
      required: true,
    },
  ],
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User", // Links the property to the person who posted it
    required: true,
  },
  isApproved: {
    type: Boolean,
    default: false, // Properties need Admin approval by default
  },
  availabilityStatus: {
    type: String,
    enum: ["available", "rented", "sold"],
    default: "available",
  },
  tenantPreference: {
    type: String,
    enum: ["family", "bachelor", "any"],
    default: "any",
  },
  furnishing: {
    type: String,
    enum: ["unfurnished", "semi-furnished", "furnished"],
    default: "unfurnished",
  },
  bedrooms: {
    type: Number,
    min: 0,
    default: 1,
  },
  bathrooms: {
    type: Number,
    min: 0,
    default: 1,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Create an index for faster searching by location
propertySchema.index({ location: "text" });
propertySchema.index({ isApproved: 1, availabilityStatus: 1, createdAt: -1 });
propertySchema.index({ ownerId: 1, createdAt: -1 });

export const Property = mongoose.model("Property", propertySchema);

// --- Inquiry Model ---
const inquirySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  message: { type: String, required: true },
  tenantType: { type: String, enum: ['family', 'bachelor'], default: 'family' },
  occupantsCount: { type: Number, min: 1, default: 1 },
  moveInDate: { type: Date },
  occupation: { type: String, trim: true },
  ownerNote: { type: String, trim: true },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'closed', 'responded'],
    default: 'pending',
  },
  createdAt: { type: Date, default: Date.now }
});

inquirySchema.index({ propertyId: 1, status: 1, createdAt: -1 });
inquirySchema.index({ userId: 1, createdAt: -1 });

export const Inquiry = mongoose.model("Inquiry", inquirySchema);

// --- Favorite Model ---
const favoriteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  createdAt: { type: Date, default: Date.now }
});

// Ensures a tenant can't favorite the same house twice
favoriteSchema.index({ userId: 1, propertyId: 1 }, { unique: true });
export const Favorite = mongoose.model("Favorite", favoriteSchema);

// --- Complaint Model ---
const complaintSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' }, // Optional
  subject: { type: String, required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ['pending', 'resolved', 'dismissed'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

export const Complaint = mongoose.model("Complaint", complaintSchema);

// --- Visit Model ---
const visitSchema = new mongoose.Schema({
  propertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  requestedDate: { type: Date, required: true },
  timeSlot: {
    type: String,
    enum: ["Morning (10 AM - 12 PM)", "Afternoon (12 PM - 4 PM)", "Evening (4 PM - 7 PM)"],
    required: true,
  },
  proposedDate: { type: Date },
  proposedTimeSlot: {
    type: String,
    enum: ["Morning (10 AM - 12 PM)", "Afternoon (12 PM - 4 PM)", "Evening (4 PM - 7 PM)"],
  },
  status: {
    type: String,
    enum: ["pending", "confirmed", "rescheduled", "rejected", "completed", "cancelled"],
    default: "pending",
  },
  ownerNote: { type: String, trim: true },
  createdAt: { type: Date, default: Date.now },
});

visitSchema.index({ ownerId: 1, status: 1, requestedDate: 1 });
visitSchema.index({ tenantId: 1, createdAt: -1 });

export const Visit = mongoose.model("Visit", visitSchema);

