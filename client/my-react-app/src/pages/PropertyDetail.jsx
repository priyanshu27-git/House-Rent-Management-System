import React, { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import API from "../api";
import { useAuth } from "../Context/AuthContext";
import {
  MapPin,
  Home,
  User,
  Phone,
  Mail,
  Send,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Heart,
  AlertTriangle,
  Clock,
  XCircle,
  CheckCircle,
  BedDouble,
  Bath,
  Sofa,
  Users,
  Lock,
  Calendar,
} from "lucide-react";

const TIME_SLOTS = [
  "Morning (10 AM - 12 PM)",
  "Afternoon (12 PM - 4 PM)",
  "Evening (4 PM - 7 PM)",
];

const getTodayDateString = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const formatFurnishing = (val) => {
  if (val === "semi-furnished") return "Semi-Furnished";
  if (val === "furnished") return "Furnished";
  return "Unfurnished";
};

const formatTenantPreference = (val) => {
  if (val === "family") return "Family Only";
  if (val === "bachelor") return "Bachelors Only";
  return "Family & Bachelors";
};

const PropertyDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inquiryForm, setInquiryForm] = useState({
    tenantType: "family",
    occupantsCount: 1,
    moveInDate: "",
    occupation: "",
    message: "",
  });
  const [sending, setSending] = useState(false);
  const [inquiryFeedback, setInquiryFeedback] = useState(null);
  const [activeInquiry, setActiveInquiry] = useState(null);
  const [visitForm, setVisitForm] = useState({
    requestedDate: "",
    timeSlot: TIME_SLOTS[0],
  });
  const [schedulingVisit, setSchedulingVisit] = useState(false);
  const [visitFeedback, setVisitFeedback] = useState(null);
  const [activeVisit, setActiveVisit] = useState(null);
  const [currentImage, setCurrentImage] = useState(0);
  const [isFavorited, setIsFavorited] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportData, setReportData] = useState({ subject: "", message: "" });

  useEffect(() => {
    const fetchProperty = async () => {
      if (!id || id === "undefined") {
        console.error(
          "Critical Error: The ID passed in the URL is 'undefined'",
        );
        return;
      }

      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        const config = token
          ? { headers: { Authorization: `Bearer ${token}` } }
          : {};
        const res = await API.get(`/api/properties/${id}`, config);
        setProperty(res.data);

        if (user?.role === "tenant" && token) {
          const [inqResult, visitResult] = await Promise.allSettled([
            API.get("/api/inquiries/my", config),
            API.get("/api/visits/my", config),
          ]);

          if (inqResult.status === "fulfilled") {
            const existing = (inqResult.value.data || []).find(
              (inq) =>
                String(inq.propertyId?._id || inq.propertyId) === String(id) &&
                ["pending", "accepted"].includes(inq.status)
            );
            setActiveInquiry(existing || null);
          }

          if (visitResult.status === "fulfilled") {
            const existingVisit = (visitResult.value.data?.visits || []).find(
              (v) =>
                String(v.propertyId?._id || v.propertyId) === String(id) &&
                ["pending", "confirmed", "rescheduled"].includes(v.status)
            );
            setActiveVisit(existingVisit || null);
          }
        } else {
          setActiveInquiry(null);
          setActiveVisit(null);
        }
      } catch (err) {
        console.error("Fetch Error:", err);
        setProperty(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProperty();
  }, [id, user?.id, user?.role]);

  const handleInquiry = async (e) => {
    e.preventDefault();
    if (!user) return navigate("/login");
    if (sending || activeInquiry) return;

    setSending(true);
    setInquiryFeedback(null);
    try {
      const token = localStorage.getItem("token");
      const res = await API.post(
        "/api/inquiries",
        {
          propertyId: id,
          tenantType: inquiryForm.tenantType,
          occupantsCount: Number(inquiryForm.occupantsCount),
          moveInDate: inquiryForm.moveInDate,
          occupation: inquiryForm.occupation,
          message: inquiryForm.message,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setActiveInquiry(res.data?.inquiry || { status: "pending" });
      setInquiryFeedback({
        type: "success",
        text: res.data?.message || "Inquiry sent successfully to the owner!",
      });
      setInquiryForm({
        tenantType: "family",
        occupantsCount: 1,
        moveInDate: "",
        occupation: "",
        message: "",
      });
    } catch (err) {
      const status = err.response?.status;
      const errMsg =
        err.response?.data?.message || "Failed to send inquiry";
      if (status === 409) {
        setActiveInquiry({ status: "pending" });
      }
      setInquiryFeedback({
        type: "error",
        text: errMsg,
      });
    } finally {
      setSending(false);
    }
  };

  const handleScheduleVisit = async (e) => {
    e.preventDefault();
    if (!user) return navigate("/login");
    if (schedulingVisit || activeVisit) return;

    setSchedulingVisit(true);
    setVisitFeedback(null);
    try {
      const token = localStorage.getItem("token");
      const res = await API.post(
        "/api/visits",
        {
          propertyId: id,
          requestedDate: visitForm.requestedDate,
          timeSlot: visitForm.timeSlot,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setActiveVisit(
        res.data?.visit || {
          status: "pending",
          requestedDate: visitForm.requestedDate,
          timeSlot: visitForm.timeSlot,
        }
      );
      setVisitFeedback({
        type: "success",
        text: res.data?.message || "Visit request sent successfully!",
      });
      setVisitForm({ requestedDate: "", timeSlot: TIME_SLOTS[0] });
    } catch (err) {
      setVisitFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to schedule visit",
      });
    } finally {
      setSchedulingVisit(false);
    }
  };

  const toggleFavorite = async () => {
    if (!user) return navigate("/login");
    try {
      // Backend: favoriteController.toggleFavorite (uses a POST for both add/remove)
      const res = await API.post(`/api/favorites/toggle/${id}`);
      setIsFavorited(res.data.favorites?.some((item) => String(item._id || item) === String(id)) ?? !isFavorited);
    } catch (err) {
      alert("Failed to update favorites");
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!user) return navigate("/login");
    try {
      // Backend: complaintController.createComplaint
      await API.post("/api/complaints", {
        propertyId: id,
        subject: reportData.subject,
        message: reportData.message,
      });
      alert("Report submitted successfully.");
      setShowReportModal(false);
      setReportData({ subject: "", message: "" });
    } catch (err) {
      alert("Failed to submit report");
    }
  };

  const nextImage = () => {
    if (property.images) {
      setCurrentImage((prev) => (prev + 1) % property.images.length);
    }
  };

  const prevImage = () => {
    if (property.images) {
      setCurrentImage(
        (prev) => (prev - 1 + property.images.length) % property.images.length,
      );
    }
  };

  if (loading)
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="animate-spin text-brand-600 w-10 h-10" />
      </div>
    );
  if (!property)
    return (
      <div className="text-center py-20 text-xl font-bold">
        Property not found
      </div>
    );

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* LEFT COLUMN: IMAGES & DETAILS */}
        <div className="lg:col-span-2 space-y-8">
          {/* Image Slider */}
          <div className="relative aspect-video rounded-3xl overflow-hidden group bg-neutral-100">
            {property.images && property.images.length > 0 ? (
              <img
                src={property.images[currentImage]}
                alt={property.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex items-center justify-center h-full text-neutral-400">
                No images available
              </div>
            )}

            {property.images?.length > 1 && (
              <>
                <button
                  onClick={prevImage}
                  className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-white/80 backdrop-blur rounded-full hover:bg-white"
                >
                  <ChevronLeft />
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-white/80 backdrop-blur rounded-full hover:bg-white"
                >
                  <ChevronRight />
                </button>
              </>
            )}

            <button
              onClick={toggleFavorite}
              className={`absolute top-6 right-6 p-3 rounded-2xl backdrop-blur transition-all ${isFavorited ? "bg-red-500 text-white" : "bg-white/80 text-neutral-600 hover:text-red-500"}`}
            >
              <Heart className={isFavorited ? "fill-current" : ""} />
            </button>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-brand-600 font-bold uppercase tracking-wider text-sm">
                <Home className="w-4 h-4" /> {property.propertyType}
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                  property.availabilityStatus === "rented"
                    ? "bg-amber-50 text-amber-700 border border-amber-200"
                    : property.availabilityStatus === "sold"
                    ? "bg-neutral-100 text-neutral-700 border border-neutral-200"
                    : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                }`}
              >
                {property.availabilityStatus || "available"}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                {formatTenantPreference(property.tenantPreference)}
              </span>
            </div>
            <h1 className="text-4xl font-display font-bold">
              {property.title}
            </h1>
            <div className="flex items-center text-neutral-500 gap-2">
              <MapPin className="w-5 h-5" /> {property.location}
            </div>
          </div>

          {/* Tier-2 Property Specifications */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="glass p-4 rounded-2xl border border-neutral-100">
              <div className="flex items-center gap-2 text-neutral-400 text-xs font-semibold uppercase">
                <BedDouble className="w-4 h-4 text-brand-600" /> Bedrooms
              </div>
              <p className="text-lg font-bold text-neutral-800 mt-1">
                {property.bedrooms ?? 1} BHK
              </p>
            </div>
            <div className="glass p-4 rounded-2xl border border-neutral-100">
              <div className="flex items-center gap-2 text-neutral-400 text-xs font-semibold uppercase">
                <Bath className="w-4 h-4 text-brand-600" /> Washrooms
              </div>
              <p className="text-lg font-bold text-neutral-800 mt-1">
                {property.bathrooms ?? 1}{" "}
                {(property.bathrooms ?? 1) === 1 ? "Bath" : "Baths"}
              </p>
            </div>
            <div className="glass p-4 rounded-2xl border border-neutral-100">
              <div className="flex items-center gap-2 text-neutral-400 text-xs font-semibold uppercase">
                <Sofa className="w-4 h-4 text-brand-600" /> Furnishing
              </div>
              <p className="text-lg font-bold text-neutral-800 mt-1">
                {formatFurnishing(property.furnishing)}
              </p>
            </div>
            <div className="glass p-4 rounded-2xl border border-neutral-100">
              <div className="flex items-center gap-2 text-neutral-400 text-xs font-semibold uppercase">
                <Users className="w-4 h-4 text-brand-600" /> Preference
              </div>
              <p className="text-lg font-bold text-neutral-800 mt-1">
                {formatTenantPreference(property.tenantPreference)}
              </p>
            </div>
          </div>

          <div className="prose prose-neutral max-w-none">
            <h3 className="text-xl font-bold">About this property</h3>
            <p className="text-neutral-600 leading-relaxed">
              {property.description}
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: CONTACT & STATUS */}
        <div className="space-y-6">
          <div className="glass p-8 rounded-3xl sticky top-8 space-y-6 border border-neutral-100">
            <div className="flex items-end justify-between gap-2">
              <div className="flex items-end gap-1">
                <span className="text-3xl font-bold">${property.price}</span>
                <span className="text-neutral-500 pb-1">/ month</span>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                  property.availabilityStatus === "rented"
                    ? "bg-amber-50 text-amber-700 border border-amber-200"
                    : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                }`}
              >
                {property.availabilityStatus || "available"}
              </span>
            </div>

            <div
              className={`flex items-center gap-2 p-3 rounded-xl text-sm font-semibold ${property.isApproved ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}
            >
              {property.isApproved ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <Clock className="w-4 h-4" />
              )}
              {property.isApproved
                ? "Verified Listing"
                : "Pending Verification"}
            </div>

            {/* Owner Contact Privacy Section */}
            <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs text-neutral-400 font-medium">
                    Listed By
                  </p>
                  <p className="text-sm font-bold text-neutral-800">
                    {property.ownerId?.name || "Property Owner"}
                  </p>
                </div>
              </div>

              {property.canViewContact &&
              (property.ownerId?.phone || property.ownerId?.email) ? (
                <div className="pt-2 border-t border-neutral-200/70 space-y-1.5 text-sm">
                  {property.ownerId?.phone && (
                    <a
                      href={`tel:${property.ownerId.phone}`}
                      className="flex items-center gap-2 text-emerald-700 font-medium hover:underline"
                    >
                      <Phone className="w-4 h-4" /> {property.ownerId.phone}
                    </a>
                  )}
                  {property.ownerId?.email && (
                    <a
                      href={`mailto:${property.ownerId.email}`}
                      className="flex items-center gap-2 text-emerald-700 font-medium hover:underline break-all"
                    >
                      <Mail className="w-4 h-4 shrink-0" />{" "}
                      {property.ownerId.email}
                    </a>
                  )}
                </div>
              ) : (
                <div className="pt-2 border-t border-neutral-200/70 flex items-start gap-2 text-xs text-neutral-500">
                  <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0 text-neutral-400" />
                  <span>
                    Owner contact details unlock once your rental inquiry is
                    accepted.
                  </span>
                </div>
              )}
            </div>

            <hr className="border-neutral-100" />

            {/* Structured Inquiry Section */}
            {inquiryFeedback && (
              <div
                className={`p-3 rounded-xl text-xs font-medium border ${
                  inquiryFeedback.type === "success"
                    ? "bg-green-50 text-green-700 border-green-200"
                    : "bg-red-50 text-red-700 border-red-200"
                }`}
              >
                {inquiryFeedback.text}
              </div>
            )}

            {property.availabilityStatus !== "available" ? (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-medium">
                This property is currently marked as{" "}
                <span className="font-bold capitalize">
                  {property.availabilityStatus}
                </span>{" "}
                and is not accepting new inquiries.
              </div>
            ) : !user ? (
              <Link
                to="/login"
                className="w-full btn-primary py-3.5 flex items-center justify-center gap-2 text-sm"
              >
                Sign in as Tenant to Send Inquiry
              </Link>
            ) : user.role !== "tenant" ? (
              <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 text-neutral-600 text-xs font-medium">
                {String(property.ownerId?._id || property.ownerId) ===
                String(user.id)
                  ? "This is your property listing."
                  : "Only tenant accounts can submit rental inquiries."}
              </div>
            ) : activeInquiry ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 space-y-1">
                <p className="text-sm font-bold flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4" />
                  {activeInquiry.status === "accepted"
                    ? "Inquiry Accepted!"
                    : "Inquiry Already Submitted"}
                </p>
                <p className="text-xs text-emerald-700">
                  {activeInquiry.status === "accepted"
                    ? "The owner accepted your inquiry. You can view their contact details above."
                    : "Your inquiry is currently pending owner review. Duplicate inquiries are disabled while active."}
                </p>
              </div>
            ) : (
              <form onSubmit={handleInquiry} className="space-y-3.5">
                <p className="text-sm font-bold text-neutral-800">
                  Send Rental Inquiry
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-600 mb-1">
                      Tenant Type
                    </label>
                    <select
                      value={inquiryForm.tenantType}
                      onChange={(e) =>
                        setInquiryForm((prev) => ({
                          ...prev,
                          tenantType: e.target.value,
                        }))
                      }
                      className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white text-sm outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="family">Family</option>
                      <option value="bachelor">Bachelor</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-600 mb-1">
                      Occupants
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      required
                      value={inquiryForm.occupantsCount}
                      onChange={(e) =>
                        setInquiryForm((prev) => ({
                          ...prev,
                          occupantsCount: e.target.value,
                        }))
                      }
                      className="w-full p-2.5 rounded-xl border border-neutral-200 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Preferred Move-in Date
                  </label>
                  <input
                    type="date"
                    required
                    value={inquiryForm.moveInDate}
                    onChange={(e) =>
                      setInquiryForm((prev) => ({
                        ...prev,
                        moveInDate: e.target.value,
                      }))
                    }
                    className="w-full p-2.5 rounded-xl border border-neutral-200 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Occupation
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    placeholder="e.g., IT Engineer, Bank Employee, Student"
                    value={inquiryForm.occupation}
                    onChange={(e) =>
                      setInquiryForm((prev) => ({
                        ...prev,
                        occupation: e.target.value,
                      }))
                    }
                    className="w-full p-2.5 rounded-xl border border-neutral-200 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Message to Owner
                  </label>
                  <textarea
                    required
                    minLength={5}
                    maxLength={1000}
                    placeholder="Introduce yourself and share any questions..."
                    className="w-full p-3 rounded-2xl border border-neutral-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none resize-none"
                    rows={4}
                    value={inquiryForm.message}
                    onChange={(e) =>
                      setInquiryForm((prev) => ({
                        ...prev,
                        message: e.target.value,
                      }))
                    }
                  />
                </div>

                <button
                  type="submit"
                  disabled={sending || Boolean(activeInquiry)}
                  className="w-full btn-primary py-3.5 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {sending ? (
                    <Loader2 className="animate-spin w-5 h-5" />
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Send Inquiry
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Schedule a Property Visit Card (Tenants + Available Property) */}
            {user?.role === "tenant" &&
              property.availabilityStatus === "available" && (
                <>
                  <hr className="border-neutral-100" />
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-neutral-800">
                      <Calendar className="w-4 h-4 text-brand-600" />
                      Schedule a Property Visit
                    </div>

                    {visitFeedback && (
                      <div
                        className={`p-3 rounded-xl text-xs font-medium border ${
                          visitFeedback.type === "success"
                            ? "bg-green-50 text-green-700 border-green-200"
                            : "bg-red-50 text-red-700 border-red-200"
                        }`}
                      >
                        {visitFeedback.text}
                      </div>
                    )}

                    {activeVisit ? (
                      <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-blue-900">
                            Active Visit Request
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                              activeVisit.status === "confirmed"
                                ? "bg-green-100 text-green-700"
                                : activeVisit.status === "rescheduled"
                                ? "bg-purple-100 text-purple-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {activeVisit.status}
                          </span>
                        </div>
                        <p className="text-xs text-blue-800">
                          {new Date(activeVisit.requestedDate).toLocaleDateString()} ·{" "}
                          {activeVisit.timeSlot}
                        </p>
                        {activeVisit.status === "rescheduled" &&
                          activeVisit.proposedDate && (
                            <p className="text-xs text-purple-800 font-medium">
                              Owner proposed:{" "}
                              {new Date(activeVisit.proposedDate).toLocaleDateString()}{" "}
                              · {activeVisit.proposedTimeSlot}{" "}
                              <Link
                                to="/dashboard"
                                className="underline font-bold ml-1"
                              >
                                Respond in Dashboard
                              </Link>
                            </p>
                          )}
                      </div>
                    ) : (
                      <form onSubmit={handleScheduleVisit} className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold text-neutral-600 mb-1">
                            Preferred Visit Date
                          </label>
                          <input
                            type="date"
                            required
                            min={getTodayDateString()}
                            value={visitForm.requestedDate}
                            onChange={(e) =>
                              setVisitForm((prev) => ({
                                ...prev,
                                requestedDate: e.target.value,
                              }))
                            }
                            className="w-full p-2.5 rounded-xl border border-neutral-200 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-neutral-600 mb-1">
                            Time Slot
                          </label>
                          <select
                            value={visitForm.timeSlot}
                            onChange={(e) =>
                              setVisitForm((prev) => ({
                                ...prev,
                                timeSlot: e.target.value,
                              }))
                            }
                            className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white text-sm outline-none focus:ring-2 focus:ring-brand-500"
                          >
                            {TIME_SLOTS.map((slot) => (
                              <option key={slot} value={slot}>
                                {slot}
                              </option>
                            ))}
                          </select>
                        </div>

                        <button
                          type="submit"
                          disabled={schedulingVisit}
                          className="w-full btn-secondary py-3 flex items-center justify-center gap-2 text-sm border-brand-200 text-brand-700 hover:bg-brand-50 disabled:opacity-60"
                        >
                          {schedulingVisit ? (
                            <Loader2 className="animate-spin w-4 h-4" />
                          ) : (
                            <>
                              <Calendar className="w-4 h-4" /> Request Property Visit
                            </>
                          )}
                        </button>
                      </form>
                    )}
                  </div>
                </>
              )}

            <button
              onClick={() => setShowReportModal(true)}
              className="w-full text-sm text-neutral-400 hover:text-red-500 flex items-center justify-center gap-2 transition-colors"
            >
              <AlertTriangle className="w-4 h-4" /> Report this listing
            </button>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full space-y-6 relative">
            <button
              onClick={() => setShowReportModal(false)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600"
            >
              <XCircle />
            </button>
            <h2 className="text-2xl font-bold text-red-600">Report Listing</h2>
            <form onSubmit={handleReport} className="space-y-4">
              <input
                type="text"
                placeholder="Subject (e.g., Wrong location)"
                required
                className="w-full p-3 rounded-xl border border-neutral-200"
                onChange={(e) =>
                  setReportData({ ...reportData, subject: e.target.value })
                }
              />
              <textarea
                placeholder="Describe the issue..."
                required
                className="w-full p-3 rounded-xl border border-neutral-200"
                rows={4}
                onChange={(e) =>
                  setReportData({ ...reportData, message: e.target.value })
                }
              />
              <button
                type="submit"
                className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700"
              >
                Submit Report
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PropertyDetail;
