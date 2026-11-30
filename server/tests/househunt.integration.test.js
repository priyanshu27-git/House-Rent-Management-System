process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_househunt";
process.env.SUPABASE_URL =
  process.env.SUPABASE_URL || "https://example.supabase.co";
process.env.SUPABASE_KEY = process.env.SUPABASE_KEY || "test_supabase_key";

import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../index.js";
import { User, Property, Inquiry, Visit } from "../models/index.js";

let mongoServer;
let app;

const getFutureDateISO = (daysAhead = 5) => {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

async function registerAndLogin({
  name,
  email,
  password = "password123",
  phone = "9876543210",
  role = "tenant",
}) {
  const regRes = await request(app).post("/api/auth/register").send({
    name,
    email,
    password,
    phone,
    role,
  });
  expect(regRes.status).toBe(201);

  const loginRes = await request(app).post("/api/auth/login").send({
    email,
    password,
  });
  expect(loginRes.status).toBe(200);

  return {
    token: loginRes.body.token,
    user: loginRes.body.user,
  };
}

async function createAdminAndLogin() {
  const hashedPassword = await bcrypt.hash("adminpass123", 10);
  await User.create({
    name: "Test Admin",
    email: "admin@test.com",
    password: hashedPassword,
    phone: "1112223334",
    role: "admin",
  });

  const loginRes = await request(app).post("/api/auth/login").send({
    email: "admin@test.com",
    password: "adminpass123",
  });
  expect(loginRes.status).toBe(200);
  return loginRes.body.token;
}

async function createAndApproveProperty(ownerToken, adminToken, overrides = {}) {
  const createRes = await request(app)
    .post("/api/properties")
    .set("Authorization", `Bearer ${ownerToken}`)
    .send({
      title: "Emerald Garden 2BHK",
      description: "Bright 2-bedroom apartment near central park.",
      price: 1800,
      location: "Udaipur, Rajasthan",
      propertyType: "Apartment",
      bedrooms: 2,
      bathrooms: 2,
      furnishing: "semi-furnished",
      tenantPreference: "any",
      images: ["https://example.com/property-1.jpg"],
      ...overrides,
    });
  expect(createRes.status).toBe(201);

  const myListingsRes = await request(app)
    .get("/api/properties/my-listings")
    .set("Authorization", `Bearer ${ownerToken}`);
  expect(myListingsRes.status).toBe(200);
  const createdProp = myListingsRes.body[0];

  const approveRes = await request(app)
    .patch(`/api/admin/properties/${createdProp._id}/approve`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({});
  expect(approveRes.status).toBe(200);
  expect(approveRes.body.property.isApproved).toBe(true);

  return createdProp._id;
}

describe("HouseHunt API Integration Suite", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    app = await createApp();
  }, 300000);

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Property.deleteMany({}),
      Inquiry.deleteMany({}),
      Visit.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });
  it("1. Public Registration Role Security: rejects role='admin' and issues valid JWTs for tenant & owner", async () => {
    const adminAttempt = await request(app).post("/api/auth/register").send({
      name: "Malicious User",
      email: "hacker@test.com",
      password: "password123",
      phone: "9999999999",
      role: "admin",
    });

    expect(adminAttempt.status).toBe(400);
    const adminCount = await User.countDocuments({ role: "admin" });
    expect(adminCount).toBe(0);

    const tenant = await registerAndLogin({
      name: "Jane Tenant",
      email: "tenant@test.com",
      role: "tenant",
    });
    expect(tenant.token).toBeTruthy();
    expect(tenant.user.role).toBe("tenant");

    const owner = await registerAndLogin({
      name: "John Owner",
      email: "owner@test.com",
      role: "owner",
    });
    expect(owner.token).toBeTruthy();
    expect(owner.user.role).toBe("owner");
  });

  it("2. Admin Approval & Public Listing Visibility: unapproved listings are hidden until admin approves", async () => {
    const owner = await registerAndLogin({
      name: "Owner One",
      email: "owner1@test.com",
      role: "owner",
    });
    const adminToken = await createAdminAndLogin();

    const createRes = await request(app)
      .post("/api/properties")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({
        title: "Lakeview Villa",
        description: "Spacious lakeside rental villa.",
        price: 3500,
        location: "Udaipur, Rajasthan",
        propertyType: "Villa",
        bedrooms: 3,
        bathrooms: 3,
        furnishing: "furnished",
        tenantPreference: "family",
        images: ["https://example.com/villa.jpg"],
      });
    expect(createRes.status).toBe(201);

    const created = await Property.findOne({ title: "Lakeview Villa" });
    expect(created).toBeTruthy();
    expect(created.isApproved).toBe(false);

    // Public list & detail hide unapproved listing
    const publicListBefore = await request(app).get("/api/properties");
    expect(publicListBefore.status).toBe(200);
    expect(publicListBefore.body).toHaveLength(0);

    const publicDetailBefore = await request(app).get(
      `/api/properties/${created._id}`
    );
    expect(publicDetailBefore.status).toBe(404);

    // Admin approves listing
    const approveRes = await request(app)
      .patch(`/api/admin/properties/${created._id}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.property.isApproved).toBe(true);

    // Now visible publicly
    const publicListAfter = await request(app).get("/api/properties");
    expect(publicListAfter.status).toBe(200);
    expect(publicListAfter.body).toHaveLength(1);
    expect(publicListAfter.body[0]._id).toBe(String(created._id));

    const publicDetailAfter = await request(app).get(
      `/api/properties/${created._id}`
    );
    expect(publicDetailAfter.status).toBe(200);
    expect(publicDetailAfter.body.title).toBe("Lakeview Villa");
  });

  it("3. Owner Contact Privacy Lock (canViewContact): unlocks phone & email only after inquiry is accepted", async () => {
    const owner = await registerAndLogin({
      name: "Owner Privacy",
      email: "ownerprivacy@test.com",
      phone: "9998887776",
      role: "owner",
    });
    const tenant = await registerAndLogin({
      name: "Tenant Privacy",
      email: "tenantprivacy@test.com",
      phone: "8887776665",
      role: "tenant",
    });
    const adminToken = await createAdminAndLogin();
    const propId = await createAndApproveProperty(owner.token, adminToken);

    // Anonymous visitor sees stripped contact
    const guestDetail = await request(app).get(`/api/properties/${propId}`);
    expect(guestDetail.status).toBe(200);
    expect(guestDetail.body.canViewContact).toBe(false);
    expect(guestDetail.body.ownerId.name).toBe("Owner Privacy");
    expect(guestDetail.body.ownerId.phone).toBeUndefined();
    expect(guestDetail.body.ownerId.email).toBeUndefined();

    // Tenant without accepted inquiry sees stripped contact
    const tenantBeforeDetail = await request(app)
      .get(`/api/properties/${propId}`)
      .set("Authorization", `Bearer ${tenant.token}`);
    expect(tenantBeforeDetail.status).toBe(200);
    expect(tenantBeforeDetail.body.canViewContact).toBe(false);
    expect(tenantBeforeDetail.body.ownerId.phone).toBeUndefined();
    expect(tenantBeforeDetail.body.ownerId.email).toBeUndefined();

    // Tenant submits structured inquiry
    const inquiryRes = await request(app)
      .post("/api/inquiries")
      .set("Authorization", `Bearer ${tenant.token}`)
      .send({
        propertyId: propId,
        tenantType: "family",
        occupantsCount: 3,
        moveInDate: getFutureDateISO(7),
        occupation: "Software Engineer",
        message: "Looking for a long-term family rental.",
      });
    expect(inquiryRes.status).toBe(201);
    const inquiryId = inquiryRes.body.inquiry._id;

    // Owner accepts inquiry
    const acceptRes = await request(app)
      .patch(`/api/inquiries/${inquiryId}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ status: "accepted", ownerNote: "Happy to schedule a tour." });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.inquiry.status).toBe("accepted");

    // Tenant now sees unlocked owner contact details
    const tenantAfterDetail = await request(app)
      .get(`/api/properties/${propId}`)
      .set("Authorization", `Bearer ${tenant.token}`);
    expect(tenantAfterDetail.status).toBe(200);
    expect(tenantAfterDetail.body.canViewContact).toBe(true);
    expect(tenantAfterDetail.body.ownerId.phone).toBe("9998887776");
    expect(tenantAfterDetail.body.ownerId.email).toBe("ownerprivacy@test.com");
  });

  it("4. Availability Toggle Without Losing Approval: hides rented listings and restores them without re-approval", async () => {
    const owner = await registerAndLogin({
      name: "Owner Toggle",
      email: "ownertoggle@test.com",
      role: "owner",
    });
    const adminToken = await createAdminAndLogin();
    const propId = await createAndApproveProperty(owner.token, adminToken);

    // Mark rented
    const rentRes = await request(app)
      .patch(`/api/properties/${propId}/availability`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ availabilityStatus: "rented" });
    expect(rentRes.status).toBe(200);
    expect(rentRes.body.property.availabilityStatus).toBe("rented");
    expect(rentRes.body.property.isApproved).toBe(true);

    // Hidden from public feed
    const publicWhileRented = await request(app).get("/api/properties");
    expect(publicWhileRented.status).toBe(200);
    expect(publicWhileRented.body).toHaveLength(0);

    // Toggle back to available
    const availRes = await request(app)
      .patch(`/api/properties/${propId}/availability`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ availabilityStatus: "available" });
    expect(availRes.status).toBe(200);
    expect(availRes.body.property.availabilityStatus).toBe("available");
    expect(availRes.body.property.isApproved).toBe(true);

    // Immediately reappears in public search
    const publicAfterReopen = await request(app).get("/api/properties");
    expect(publicAfterReopen.status).toBe(200);
    expect(publicAfterReopen.body).toHaveLength(1);
    expect(publicAfterReopen.body[0]._id).toBe(String(propId));
  });

  it("5. Cross-Owner Inquiry Authorization Protection: Owner B gets 403 updating Owner A's inquiry", async () => {
    const ownerA = await registerAndLogin({
      name: "Owner A",
      email: "ownera@test.com",
      role: "owner",
    });
    const ownerB = await registerAndLogin({
      name: "Owner B",
      email: "ownerb@test.com",
      role: "owner",
    });
    const tenant = await registerAndLogin({
      name: "Tenant C",
      email: "tenantc@test.com",
      role: "tenant",
    });
    const adminToken = await createAdminAndLogin();
    const propId = await createAndApproveProperty(ownerA.token, adminToken);

    const inquiryRes = await request(app)
      .post("/api/inquiries")
      .set("Authorization", `Bearer ${tenant.token}`)
      .send({
        propertyId: propId,
        tenantType: "bachelor",
        occupantsCount: 1,
        moveInDate: getFutureDateISO(5),
        occupation: "Analyst",
        message: "Interested in moving in next week.",
      });
    expect(inquiryRes.status).toBe(201);
    const inquiryId = inquiryRes.body.inquiry._id;

    // Owner B attempts to mutate Owner A's inquiry
    const forbiddenRes = await request(app)
      .patch(`/api/inquiries/${inquiryId}`)
      .set("Authorization", `Bearer ${ownerB.token}`)
      .send({ status: "accepted" });

    expect(forbiddenRes.status).toBe(403);
    const savedInquiry = await Inquiry.findById(inquiryId);
    expect(savedInquiry.status).toBe("pending");
  });

  it("6. Visit Scheduling & Double-Booking Conflict Prevention: blocks confirming two visits in the same date + slot with 409", async () => {
    const owner = await registerAndLogin({
      name: "Owner Visits",
      email: "ownervisits@test.com",
      role: "owner",
    });
    const tenantA = await registerAndLogin({
      name: "Tenant A",
      email: "tenanta@test.com",
      role: "tenant",
    });
    const tenantB = await registerAndLogin({
      name: "Tenant B",
      email: "tenantb@test.com",
      role: "tenant",
    });
    const adminToken = await createAdminAndLogin();
    const propId = await createAndApproveProperty(owner.token, adminToken);

    const visitDate = getFutureDateISO(4);
    const slot = "Morning (10 AM - 12 PM)";

    // Tenant A requests visit
    const visitARes = await request(app)
      .post("/api/visits")
      .set("Authorization", `Bearer ${tenantA.token}`)
      .send({
        propertyId: propId,
        requestedDate: visitDate,
        timeSlot: slot,
      });
    expect(visitARes.status).toBe(201);
    const visitAId = visitARes.body.visit._id;

    // Owner confirms Tenant A's visit
    const confirmARes = await request(app)
      .patch(`/api/visits/${visitAId}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ status: "confirmed" });
    expect(confirmARes.status).toBe(200);
    expect(confirmARes.body.visit.status).toBe("confirmed");

    // Tenant B requests visit on same date and slot
    const visitBRes = await request(app)
      .post("/api/visits")
      .set("Authorization", `Bearer ${tenantB.token}`)
      .send({
        propertyId: propId,
        requestedDate: visitDate,
        timeSlot: slot,
      });
    expect(visitBRes.status).toBe(201);
    const visitBId = visitBRes.body.visit._id;

    // Owner tries to confirm Tenant B's overlapping visit -> 409 Conflict
    const confirmBRes = await request(app)
      .patch(`/api/visits/${visitBId}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ status: "confirmed" });
    expect(confirmBRes.status).toBe(409);

    const visitBAfter = await Visit.findById(visitBId);
    expect(visitBAfter.status).toBe("pending");
  });

  it("7. Tenant Inquiry Withdrawal & Visit Cancellation Security: cancels own records and protects with 403 on cross-tenant attempts", async () => {
    const owner = await registerAndLogin({
      name: "Owner Test Seven",
      email: "owner7@test.com",
      role: "owner",
    });
    const tenantA = await registerAndLogin({
      name: "Tenant Seven A",
      email: "tenant7a@test.com",
      role: "tenant",
    });
    const tenantB = await registerAndLogin({
      name: "Tenant Seven B",
      email: "tenant7b@test.com",
      role: "tenant",
    });
    const adminToken = await createAdminAndLogin();
    const propId = await createAndApproveProperty(owner.token, adminToken);

    // Tenant A creates a pending inquiry on an approved listing
    const inquiryRes = await request(app)
      .post("/api/inquiries")
      .set("Authorization", `Bearer ${tenantA.token}`)
      .send({
        propertyId: propId,
        tenantType: "family",
        occupantsCount: 2,
        moveInDate: getFutureDateISO(7),
        occupation: "Engineer",
        message: "Interested in renting this property.",
      });
    expect(inquiryRes.status).toBe(201);
    const inquiryId = inquiryRes.body.inquiry._id;

    // Tenant A creates a pending visit on an approved listing
    const visitRes = await request(app)
      .post("/api/visits")
      .set("Authorization", `Bearer ${tenantA.token}`)
      .send({
        propertyId: propId,
        requestedDate: getFutureDateISO(5),
        timeSlot: "Afternoon (12 PM - 4 PM)",
      });
    expect(visitRes.status).toBe(201);
    const visitId = visitRes.body.visit._id;

    // Tenant B attempts to call PATCH /api/inquiries/:id/cancel on Tenant A's inquiry -> 403 Forbidden
    const crossCancelInquiryRes = await request(app)
      .patch(`/api/inquiries/${inquiryId}/cancel`)
      .set("Authorization", `Bearer ${tenantB.token}`)
      .send({});
    expect(crossCancelInquiryRes.status).toBe(403);

    // Tenant B attempts to call PATCH /api/visits/:id/cancel on Tenant A's visit -> 403 Forbidden
    const crossCancelVisitRes = await request(app)
      .patch(`/api/visits/${visitId}/cancel`)
      .set("Authorization", `Bearer ${tenantB.token}`)
      .send({});
    expect(crossCancelVisitRes.status).toBe(403);

    // Tenant A calls PATCH /api/inquiries/:id/cancel -> 200, status becomes "closed"
    const cancelInquiryRes = await request(app)
      .patch(`/api/inquiries/${inquiryId}/cancel`)
      .set("Authorization", `Bearer ${tenantA.token}`)
      .send({});
    expect(cancelInquiryRes.status).toBe(200);
    expect(cancelInquiryRes.body.inquiry.status).toBe("closed");

    const inquiryAfter = await Inquiry.findById(inquiryId);
    expect(inquiryAfter.status).toBe("closed");

    // Tenant A calls PATCH /api/visits/:id/cancel -> 200, status becomes "cancelled"
    const cancelVisitRes = await request(app)
      .patch(`/api/visits/${visitId}/cancel`)
      .set("Authorization", `Bearer ${tenantA.token}`)
      .send({});
    expect(cancelVisitRes.status).toBe(200);
    expect(cancelVisitRes.body.visit.status).toBe("cancelled");

    const visitAfter = await Visit.findById(visitId);
    expect(visitAfter.status).toBe("cancelled");

    // Calling PATCH /api/visits/:id/cancel a second time on the already-cancelled visit -> rejected with 400
    const cancelAgainRes = await request(app)
      .patch(`/api/visits/${visitId}/cancel`)
      .set("Authorization", `Bearer ${tenantA.token}`)
      .send({});
    expect(cancelAgainRes.status).toBe(400);
    expect(cancelAgainRes.body.message).toBe(
      "Only pending or rescheduled visits can be cancelled"
    );
  });
});
