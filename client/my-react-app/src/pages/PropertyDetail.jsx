import React, { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import API from "../api";
import { useAuth } from "../Context/AuthContext";
import { formatINR, formatDateDDMMYYYY } from "../utils/formatters";
import DatePickerField from "../components/DatePickerField";
import {
  MapPin,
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
  ArrowLeft,
  ShieldCheck,
  Building2,
  Share2,
  Check,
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
  if (val === "family") return "Family";
  if (val === "bachelor") return "Bachelor";
  return "All Tenants";
};

const PropertyDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeActionTab, setActiveActionTab] = useState("inquiry");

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
  const [copiedShare, setCopiedShare] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportData, setReportData] = useState({ subject: "", message: "" });

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    });
  };

  useEffect(() => {
    const fetchProperty = async () => {
      if (!id || id === "undefined") {
        console.error(
          "Critical Error: The ID passed in the URL is 'undefined'"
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
        setCurrentImage(0);

        if (token) {
          API.get("/api/favorites", config)
            .then((favRes) => {
              const exists = (favRes.data || []).some(
                (item) => String(item._id || item) === String(id)
              );
              setIsFavorited(exists);
            })
            .catch(() => {});
        } else {
          setIsFavorited(false);
        }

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
      const errMsg = err.response?.data?.message || "Failed to send inquiry";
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
      const token = localStorage.getItem("token");
      const res = await API.post(
        `/api/favorites/toggle/${id}`,
        {},
        token ? { headers: { Authorization: `Bearer ${token}` } } : {}
      );
      const updated = res.data.favorites?.some(
        (item) => String(item._id || item) === String(id)
      );
      setIsFavorited(
        typeof res.data.isFavorite === "boolean"
          ? res.data.isFavorite
          : typeof updated === "boolean"
          ? updated
          : !isFavorited
      );
    } catch (err) {
      alert("Failed to update favorites");
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!user) return navigate("/login");
    try {
      const token = localStorage.getItem("token");
      await API.post(
        "/api/complaints",
        {
          propertyId: id,
          subject: reportData.subject,
          message: reportData.message,
        },
        token ? { headers: { Authorization: `Bearer ${token}` } } : {}
      );
      alert("Report submitted successfully.");
      setShowReportModal(false);
      setReportData({ subject: "", message: "" });
    } catch (err) {
      alert("Failed to submit report");
    }
  };

  const nextImage = () => {
    if (property?.images?.length) {
      setCurrentImage((prev) => (prev + 1) % property.images.length);
    }
  };

  const prevImage = () => {
    if (property?.images?.length) {
      setCurrentImage(
        (prev) => (prev - 1 + property.images.length) % property.images.length
      );
    }
  };

  if (loading) {
    return (
      <div className="bg-[#FAFAF9] min-h-screen pb-20">
        <div className="bg-white border-b border-stone-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="h-5 w-44 bg-stone-200/70 rounded-lg animate-pulse" />
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6 animate-pulse">
          <div className="bg-white rounded-2xl border border-stone-200/90 p-4">
            <div className="aspect-[16/9] max-h-[440px] w-full rounded-xl bg-stone-200/70" />
            <div className="grid grid-cols-5 gap-2.5 mt-3">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-16 sm:h-20 rounded-xl bg-stone-200/60" />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white rounded-2xl border border-stone-200/90 p-6 h-40" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-white rounded-2xl border border-stone-200/90 p-4 h-24"
                  />
                ))}
              </div>
              <div className="bg-white rounded-2xl border border-stone-200/90 p-6 h-44" />
            </div>
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white rounded-2xl border border-stone-200/90 p-5 h-36" />
              <div className="bg-white rounded-2xl border border-stone-200/90 p-6 h-80" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="bg-[#FAFAF9] min-h-screen px-4 py-20">
        <div className="max-w-lg mx-auto bg-white rounded-3xl border border-stone-200/90 p-10 text-center shadow-xs">
          <Building2 className="w-12 h-12 mx-auto text-stone-300 mb-3" />
          <h2 className="text-xl font-bold text-slate-900">Property not found</h2>
          <p className="text-sm text-slate-500 mt-1.5">
            This listing may have been removed or is not publicly available.
          </p>
          <Link
            to="/properties"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-all"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Available Homes
          </Link>
        </div>
      </div>
    );
  }

  const images = property.images || [];
  const ownerName = property.ownerId?.name || "Property Owner";
  const ownerInitial = ownerName.trim().charAt(0).toUpperCase() || "O";
  const isRented = property.availabilityStatus === "rented";
  const isSold = property.availabilityStatus === "sold";
  const inputClass =
    "w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 focus:bg-white transition-all";

  return (
    <div className="bg-[#FAFAF9] min-h-screen pb-20">
      {/* Top Breadcrumb Bar */}
      <div className="bg-white border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <Link
            to="/properties"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Available Homes
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleShare}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                copiedShare
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-stone-50 hover:bg-stone-100 text-slate-600 hover:text-slate-900 border-stone-200"
              }`}
              title="Share property link"
            >
              {copiedShare ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Share Property</span>
                </>
              )}
            </button>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                property.isApproved
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                  : "bg-amber-50 text-amber-700 border border-amber-200/80"
              }`}
            >
              {property.isApproved ? (
                <CheckCircle className="w-3.5 h-3.5" />
              ) : (
                <Clock className="w-3.5 h-3.5" />
              )}
              {property.isApproved ? "Verified Listing" : "Pending Verification"}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Editorial Multi-Photo Gallery */}
        <div className="bg-white rounded-2xl border border-stone-200/90 p-3 sm:p-4 shadow-xs">
          <div className="relative aspect-[16/9] max-h-[440px] w-full rounded-xl overflow-hidden bg-stone-100">
            {images.length > 0 ? (
              <img
                src={images[currentImage]}
                alt={property.title}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-stone-400 gap-2">
                <Building2 className="w-12 h-12 text-stone-300" />
                <span className="text-sm font-medium">No images available</span>
              </div>
            )}

            <div className="absolute top-3.5 left-3.5 bg-white/95 backdrop-blur-xs text-slate-800 text-xs font-semibold px-3 py-1 rounded-full shadow-xs">
              {property.propertyType || "Apartment"}
            </div>

            <button
              type="button"
              onClick={toggleFavorite}
              aria-label={
                isFavorited ? "Remove from favorites" : "Add to favorites"
              }
              className={`absolute top-3.5 right-3.5 p-2.5 rounded-full bg-white/95 hover:bg-white shadow-xs transition-all cursor-pointer ${
                isFavorited
                  ? "text-rose-500"
                  : "text-slate-600 hover:text-rose-500"
              }`}
            >
              <Heart className={`w-5 h-5 ${isFavorited ? "fill-current" : ""}`} />
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevImage}
                  aria-label="Previous photo"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 p-2 bg-white/90 hover:bg-white text-slate-800 rounded-full shadow-xs transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={nextImage}
                  aria-label="Next photo"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-2 bg-white/90 hover:bg-white text-slate-800 rounded-full shadow-xs transition-all cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-2.5 mt-3">
              {images.slice(0, 5).map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setCurrentImage(idx)}
                  className={`relative h-16 sm:h-20 rounded-xl overflow-hidden bg-stone-100 transition-all cursor-pointer ${
                    currentImage === idx
                      ? "ring-2 ring-emerald-600 ring-offset-2"
                      : "opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${property.title} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 2-Column Desktop Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-7 space-y-6">
            {/* Header & Price Card */}
            <div className="bg-white rounded-2xl border border-stone-200/90 p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                    isRented || isSold
                      ? "bg-stone-100 text-slate-700 border border-stone-200"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isRented || isSold ? "bg-slate-400" : "bg-emerald-600"
                    }`}
                  />
                  {isRented
                    ? "Currently Rented"
                    : isSold
                    ? "Sold"
                    : "Available Now"}
                </span>

                <div className="flex items-baseline gap-1">
                  <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
                    {formatINR(property.price)}
                  </span>
                  <span className="text-sm text-slate-500">/ month</span>
                </div>
              </div>

              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {property.title}
                </h1>
                <div className="flex items-center gap-2 text-slate-500 text-sm mt-2">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{property.location}</span>
                </div>
              </div>
            </div>

            {/* Tier-2 Specification Bento Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-2xl border border-stone-200/90 p-4 shadow-xs">
                <div className="flex items-center gap-1.5 text-slate-400 text-xs font-semibold uppercase tracking-wide">
                  <BedDouble className="w-4 h-4 text-emerald-600" />
                  Bedrooms
                </div>
                <p className="text-base font-bold text-slate-900 mt-1.5">
                  {property.bedrooms ?? 1} BHK
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200/90 p-4 shadow-xs">
                <div className="flex items-center gap-1.5 text-slate-400 text-xs font-semibold uppercase tracking-wide">
                  <Bath className="w-4 h-4 text-emerald-600" />
                  Bathrooms
                </div>
                <p className="text-base font-bold text-slate-900 mt-1.5">
                  {property.bathrooms ?? 1}{" "}
                  {(property.bathrooms ?? 1) === 1 ? "Bath" : "Baths"}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200/90 p-4 shadow-xs">
                <div className="flex items-center gap-1.5 text-slate-400 text-xs font-semibold uppercase tracking-wide">
                  <Sofa className="w-4 h-4 text-emerald-600" />
                  Furnishing
                </div>
                <p className="text-base font-bold text-slate-900 mt-1.5">
                  {formatFurnishing(property.furnishing)}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200/90 p-4 shadow-xs">
                <div className="flex items-center gap-1.5 text-slate-400 text-xs font-semibold uppercase tracking-wide">
                  <Users className="w-4 h-4 text-emerald-600" />
                  Preferred Tenant
                </div>
                <p className="text-base font-bold text-slate-900 mt-1.5">
                  {formatTenantPreference(property.tenantPreference)}
                </p>
              </div>
            </div>

            {/* Description Card */}
            <div className="bg-white rounded-2xl border border-stone-200/90 p-6 shadow-xs space-y-3">
              <h2 className="text-lg font-bold text-slate-900">
                About This Property
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </div>
          </div>

          {/* RIGHT STICKY ACTION SIDEBAR */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24 space-y-5">
              {/* Owner Contact Privacy Card */}
              <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-800 font-bold text-base flex items-center justify-center shrink-0">
                    {ownerInitial}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {ownerName}
                    </p>
                    <p className="text-xs font-medium text-emerald-700 flex items-center gap-1 mt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verified Property Owner
                    </p>
                  </div>
                </div>

                {property.canViewContact &&
                (property.ownerId?.phone || property.ownerId?.email) ? (
                  <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-3.5 space-y-2 text-sm">
                    {property.ownerId?.phone && (
                      <a
                        href={`tel:${property.ownerId.phone}`}
                        className="flex items-center gap-2 text-emerald-800 font-semibold hover:underline"
                      >
                        <Phone className="w-4 h-4 shrink-0" />
                        {property.ownerId.phone}
                      </a>
                    )}
                    {property.ownerId?.email && (
                      <a
                        href={`mailto:${property.ownerId.email}`}
                        className="flex items-center gap-2 text-emerald-800 font-semibold hover:underline break-all"
                      >
                        <Mail className="w-4 h-4 shrink-0" />
                        {property.ownerId.email}
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-3.5 flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
                    <Lock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      Owner phone &amp; email unlock automatically once your
                      rental inquiry is accepted.
                    </span>
                  </div>
                )}
              </div>

              {/* Tabbed Tenant Action Console */}
              <div className="bg-white rounded-2xl border border-stone-200/90 p-5 sm:p-6 shadow-xs space-y-5">
                {property.availabilityStatus !== "available" ? (
                  <div className="p-4 rounded-xl bg-stone-100 border border-stone-200 text-slate-700 text-sm font-medium">
                    This property is currently marked as{" "}
                    <span className="font-bold capitalize">
                      {property.availabilityStatus}
                    </span>
                    .
                  </div>
                ) : !user ? (
                  <div className="space-y-4 text-center py-2">
                    <p className="text-sm text-slate-600">
                      Log in as a tenant to send an inquiry or book a visit
                    </p>
                    <Link
                      to="/login"
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs transition-all"
                    >
                      Log In to Continue
                    </Link>
                  </div>
                ) : user.role !== "tenant" ? (
                  <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-slate-600 text-xs font-medium text-center">
                    {String(property.ownerId?._id || property.ownerId) ===
                    String(user.id)
                      ? "Viewing your own listing as Owner"
                      : "Viewing listing as Owner/Admin"}
                  </div>
                ) : (
                  <>
                    {/* 2-Button Segmented Control */}
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-stone-100 border border-stone-200/60">
                      <button
                        type="button"
                        onClick={() => setActiveActionTab("inquiry")}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          activeActionTab === "inquiry"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        1. Send Rental Inquiry
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveActionTab("visit")}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          activeActionTab === "visit"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        2. Schedule Visit
                      </button>
                    </div>

                    {/* Tab 1: Inquiry */}
                    {activeActionTab === "inquiry" && (
                      <div className="space-y-4">
                        {inquiryFeedback && (
                          <div
                            className={`p-3 rounded-xl text-xs font-medium border ${
                              inquiryFeedback.type === "success"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }`}
                          >
                            {inquiryFeedback.text}
                          </div>
                        )}

                        {activeInquiry ? (
                          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 space-y-1.5">
                            <p className="text-sm font-bold flex items-center gap-1.5">
                              <CheckCircle className="w-4 h-4" />
                              {activeInquiry.status === "accepted"
                                ? "Inquiry Accepted!"
                                : "Inquiry Already Submitted"}
                            </p>
                            <p className="text-xs text-emerald-700 leading-relaxed">
                              {activeInquiry.status === "accepted"
                                ? "The owner accepted your inquiry. You can view their contact details above."
                                : "Your inquiry is currently pending owner review. Duplicate inquiries are disabled while active."}
                            </p>
                          </div>
                        ) : (
                          <form onSubmit={handleInquiry} className="space-y-3.5">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                                  className={inputClass}
                                >
                                  <option value="family">Family</option>
                                  <option value="bachelor">Bachelor</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                                  className={inputClass}
                                />
                              </div>
                            </div>

                            <div>
                              <DatePickerField
                                label="Preferred Move-in Date"
                                required
                                minDate={getTodayDateString()}
                                value={inquiryForm.moveInDate}
                                onChange={(val) =>
                                  setInquiryForm((prev) => ({
                                    ...prev,
                                    moveInDate: val,
                                  }))
                                }
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                                className={inputClass}
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">
                                Message to Owner
                              </label>
                              <textarea
                                required
                                minLength={5}
                                maxLength={1000}
                                placeholder="Introduce yourself and share any questions..."
                                className={`${inputClass} resize-none`}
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
                              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                            >
                              {sending ? (
                                <Loader2 className="animate-spin w-4 h-4" />
                              ) : (
                                <>
                                  <Send className="w-4 h-4" /> Send Inquiry
                                </>
                              )}
                            </button>
                          </form>
                        )}
                      </div>
                    )}

                    {/* Tab 2: Visit */}
                    {activeActionTab === "visit" && (
                      <div className="space-y-4">
                        {visitFeedback && (
                          <div
                            className={`p-3 rounded-xl text-xs font-medium border ${
                              visitFeedback.type === "success"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }`}
                          >
                            {visitFeedback.text}
                          </div>
                        )}

                        {activeVisit ? (
                          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900">
                                Active Visit Request
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                                  activeVisit.status === "confirmed"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : activeVisit.status === "rescheduled"
                                    ? "bg-purple-100 text-purple-700"
                                    : "bg-amber-100 text-amber-700"
                                }`}
                              >
                                {activeVisit.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-700">
                              {formatDateDDMMYYYY(
                                activeVisit.requestedDate
                              )}{" "}
                              &middot; {activeVisit.timeSlot}
                            </p>
                            {activeVisit.status === "rescheduled" &&
                              activeVisit.proposedDate && (
                                <p className="text-xs text-purple-800 font-medium">
                                  Owner proposed:{" "}
                                  {formatDateDDMMYYYY(
                                    activeVisit.proposedDate
                                  )}{" "}
                                  &middot; {activeVisit.proposedTimeSlot}{" "}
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
                          <form
                            onSubmit={handleScheduleVisit}
                            className="space-y-3.5"
                          >
                            <div>
                              <DatePickerField
                                label="Preferred Visit Date"
                                required
                                minDate={getTodayDateString()}
                                value={visitForm.requestedDate}
                                onChange={(val) =>
                                  setVisitForm((prev) => ({
                                    ...prev,
                                    requestedDate: val,
                                  }))
                                }
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                                className={inputClass}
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
                              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                            >
                              {schedulingVisit ? (
                                <Loader2 className="animate-spin w-4 h-4" />
                              ) : (
                                <>
                                  <Calendar className="w-4 h-4" /> Request
                                  Property Visit
                                </>
                              )}
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="w-full text-xs font-medium text-slate-400 hover:text-red-600 flex items-center justify-center gap-1.5 py-2 transition-colors cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" /> Report this listing
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 max-w-md w-full space-y-5 relative shadow-xl">
            <button
              type="button"
              onClick={() => setShowReportModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <XCircle className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-red-600">Report Listing</h2>
            <form onSubmit={handleReport} className="space-y-4">
              <input
                type="text"
                placeholder="Subject (e.g., Wrong location)"
                required
                className={inputClass}
                onChange={(e) =>
                  setReportData({ ...reportData, subject: e.target.value })
                }
              />
              <textarea
                placeholder="Describe the issue..."
                required
                className={`${inputClass} resize-none`}
                rows={4}
                onChange={(e) =>
                  setReportData({ ...reportData, message: e.target.value })
                }
              />
              <button
                type="submit"
                className="w-full bg-red-600 text-white py-3 rounded-xl text-sm font-semibold hover:bg-red-700 transition-colors cursor-pointer"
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
