import React, { useState, useEffect } from "react";
import API from "../api";
import { useAuth } from "../Context/AuthContext";
import { Link } from "react-router-dom";
import { formatDateDDMMYYYY } from "../utils/formatters";
import DatePickerField from "../components/DatePickerField";
import {
  LayoutDashboard,
  Home,
  MessageSquare,
  Users,
  CheckCircle,
  Clock,
  Loader2,
  Plus,
  Trash2,
  Heart,
  ExternalLink,
  Calendar,
  KeyRound,
  Phone,
  Mail,
  Briefcase,
  Check,
  X,
  Lock,
  Building2,
} from "lucide-react";
import PropertyCard from "../components/PropertyCard";

const VISIT_TIME_SLOTS = [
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

const getStatusBadgeClass = (status) => {
  switch (status) {
    case "accepted":
    case "confirmed":
    case "completed":
    case "responded":
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    case "pending":
    case "rescheduled":
      return "bg-amber-50 text-amber-700 border border-amber-200";
    case "rejected":
    case "closed":
    case "cancelled":
      return "bg-stone-100 text-slate-600 border border-stone-200";
    default:
      return "bg-amber-50 text-amber-700 border border-amber-200";
  }
};

const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState({
    inquiries: [],
    visits: [],
    properties: [],
    favorites: [],
    users: [],
    stats: null,
    ownerStats: null,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [ownerNotes, setOwnerNotes] = useState({});
  const [updatingInquiryId, setUpdatingInquiryId] = useState(null);
  const [visitNotes, setVisitNotes] = useState({});
  const [rescheduleDrafts, setRescheduleDrafts] = useState({});
  const [updatingVisitId, setUpdatingVisitId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const requests = [
        API.get("/api/inquiries/my", config),
        API.get("/api/visits/my", config),
      ];

      if (user?.role === "owner") {
        requests.push(API.get("/api/properties/my-listings", config));
        requests.push(API.get("/api/properties/owner/stats", config));
      } else if (user?.role === "admin") {
        requests.push(API.get("/api/admin/users", config));
        requests.push(API.get("/api/admin/properties", config));
        requests.push(API.get("/api/admin/stats", config));
      } else if (user?.role === "tenant") {
        requests.push(API.get("/api/favorites", config));
      }

      const results = await Promise.all(requests);

      const newData = {
        inquiries: results[0].data,
        visits: results[1]?.data?.visits || [],
        properties: [],
        favorites: [],
        users: [],
        stats: null,
        ownerStats: null,
      };

      if (user?.role === "owner") {
        newData.properties = results[2].data;
        newData.ownerStats = results[3]?.data?.stats || null;
      } else if (user?.role === "admin") {
        newData.users = results[2].data;
        newData.properties = results[3].data;
        newData.stats = results[4].data;
      } else if (user?.role === "tenant") {
        newData.favorites = results[2].data;
      }

      setData(newData);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const handleApprove = async (id) => {
    try {
      await API.patch(
        `/api/admin/properties/${id}/approve`,
        {},
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      fetchData();
    } catch (err) {
      alert("Approval failed");
    }
  };

  const handleDeleteProperty = async (id) => {
    if (!window.confirm("Delete this listing?")) return;
    try {
      await API.delete(`/api/properties/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      fetchData();
    } catch (err) {
      alert("Delete failed");
    }
  };

  const handleInquiryStatus = async (inquiryId, status) => {
    if (updatingInquiryId) return;
    setUpdatingInquiryId(inquiryId);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const noteText = ownerNotes[inquiryId]?.trim();
      const payload = noteText ? { status, ownerNote: noteText } : { status };

      const res = await API.patch(
        `/api/inquiries/${inquiryId}`,
        payload,
        config
      );
      const updated = res.data?.inquiry;

      setData((prev) => {
        const prevItem = prev.inquiries.find((item) => item._id === inquiryId);
        const wasPending = prevItem?.status === "pending";
        const updatedInquiries = prev.inquiries.map((inq) =>
          inq._id === inquiryId
            ? {
                ...inq,
                status: updated?.status || status,
                ownerNote:
                  updated?.ownerNote !== undefined
                    ? updated.ownerNote
                    : noteText ?? inq.ownerNote,
              }
            : inq
        );

        let updatedOwnerStats = prev.ownerStats;
        if (prev.ownerStats && wasPending && status !== "pending") {
          updatedOwnerStats = {
            ...prev.ownerStats,
            pendingInquiries: Math.max(
              0,
              (prev.ownerStats.pendingInquiries || 0) - 1
            ),
          };
        }

        return {
          ...prev,
          inquiries: updatedInquiries,
          ownerStats: updatedOwnerStats,
        };
      });

      if (user?.role === "owner") {
        const statsRes = await API.get("/api/properties/owner/stats", config);
        if (statsRes.data?.stats) {
          setData((prev) => ({ ...prev, ownerStats: statsRes.data.stats }));
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update inquiry status");
    } finally {
      setUpdatingInquiryId(null);
    }
  };

  const handleOwnerVisitAction = async (visitId, status) => {
    if (updatingVisitId) return;
    setUpdatingVisitId(visitId);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const ownerNote = visitNotes[visitId]?.trim();
      const payload = { status };
      if (ownerNote) payload.ownerNote = ownerNote;

      if (status === "rescheduled") {
        const draft = rescheduleDrafts[visitId] || {};
        if (!draft.proposedDate || !draft.proposedTimeSlot) {
          alert("Please select a proposed date and time slot to reschedule.");
          setUpdatingVisitId(null);
          return;
        }
        payload.proposedDate = draft.proposedDate;
        payload.proposedTimeSlot = draft.proposedTimeSlot;
      }

      const res = await API.patch(`/api/visits/${visitId}`, payload, config);
      const updatedVisit = res.data?.visit;

      setData((prev) => ({
        ...prev,
        visits: prev.visits.map((v) =>
          v._id === visitId
            ? {
                ...v,
                status: updatedVisit?.status || status,
                proposedDate: updatedVisit?.proposedDate ?? v.proposedDate,
                proposedTimeSlot:
                  updatedVisit?.proposedTimeSlot ?? v.proposedTimeSlot,
                ownerNote:
                  updatedVisit?.ownerNote !== undefined
                    ? updatedVisit.ownerNote
                    : ownerNote ?? v.ownerNote,
              }
            : v
        ),
      }));

      setRescheduleDrafts((prev) => ({
        ...prev,
        [visitId]: { ...prev[visitId], open: false },
      }));

      if (user?.role === "owner") {
        const statsRes = await API.get("/api/properties/owner/stats", config);
        if (statsRes.data?.stats) {
          setData((prev) => ({ ...prev, ownerStats: statsRes.data.stats }));
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update visit status");
    } finally {
      setUpdatingVisitId(null);
    }
  };

  const handleTenantVisitRespond = async (visitId, action) => {
    if (updatingVisitId) return;
    setUpdatingVisitId(visitId);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await API.patch(
        `/api/visits/${visitId}/respond`,
        { action },
        config
      );
      const updatedVisit = res.data?.visit;

      setData((prev) => ({
        ...prev,
        visits: prev.visits.map((v) =>
          v._id === visitId
            ? {
                ...v,
                status:
                  updatedVisit?.status ||
                  (action === "accept" ? "confirmed" : "rejected"),
                requestedDate: updatedVisit?.requestedDate ?? v.requestedDate,
                timeSlot: updatedVisit?.timeSlot ?? v.timeSlot,
                proposedDate: updatedVisit?.proposedDate,
                proposedTimeSlot: updatedVisit?.proposedTimeSlot,
              }
            : v
        ),
      }));
    } catch (err) {
      alert(
        err.response?.data?.message || "Failed to respond to rescheduled visit"
      );
    } finally {
      setUpdatingVisitId(null);
    }
  };

  const handleCancelInquiry = async (inquiryId) => {
    if (updatingInquiryId) return;
    setUpdatingInquiryId(inquiryId);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await API.patch(
        `/api/inquiries/${inquiryId}/cancel`,
        {},
        config
      );
      const updated = res.data?.inquiry;

      setData((prev) => ({
        ...prev,
        inquiries: prev.inquiries.map((inq) =>
          inq._id === inquiryId || inq.id === inquiryId
            ? {
                ...inq,
                status: updated?.status || "closed",
              }
            : inq
        ),
      }));
    } catch (err) {
      alert(err.response?.data?.message || "Failed to withdraw inquiry");
    } finally {
      setUpdatingInquiryId(null);
    }
  };

  const handleCancelVisit = async (visitId) => {
    if (updatingVisitId) return;
    setUpdatingVisitId(visitId);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await API.patch(`/api/visits/${visitId}/cancel`, {}, config);
      const updated = res.data?.visit;

      setData((prev) => ({
        ...prev,
        visits: prev.visits.map((v) =>
          v._id === visitId
            ? {
                ...v,
                status: updated?.status || "cancelled",
              }
            : v
        ),
      }));
    } catch (err) {
      alert(err.response?.data?.message || "Failed to cancel visit");
    } finally {
      setUpdatingVisitId(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-[#FAFAF9] min-h-screen pb-20">
        <div className="bg-white border-b border-stone-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse">
            <div className="h-7 w-64 bg-stone-200/80 rounded-lg" />
            <div className="h-4 w-80 bg-stone-200/60 rounded-lg mt-2" />
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-stone-200/90 p-5 h-32"
            />
          ))}
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    ...(user?.role === "owner" || user?.role === "admin"
      ? [
          {
            id: "properties",
            label: user?.role === "admin" ? "Manage Listings" : "My Listings",
            icon: Home,
            count: data.properties.length,
          },
        ]
      : []),
    {
      id: "inquiries",
      label: "Inquiries",
      icon: MessageSquare,
      count: data.inquiries.length,
    },
    {
      id: "visits",
      label: "Visits",
      icon: Calendar,
      count: data.visits.length,
    },
    ...(user?.role === "tenant"
      ? [
          {
            id: "favorites",
            label: "Favorites",
            icon: Heart,
            count: data.favorites.length,
          },
        ]
      : []),
    ...(user?.role === "admin"
      ? [
          {
            id: "users",
            label: "Users",
            icon: Users,
            count: data.users.length,
          },
        ]
      : []),
  ];

  return (
    <div className="bg-[#FAFAF9] min-h-screen pb-20">
      {/* Page Header */}
      <div className="bg-white border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  {user?.role} Console
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
                Welcome back, {user?.name}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {user?.role === "owner"
                  ? "Monitor property availability, tenant screening inquiries, and scheduled visits."
                  : user?.role === "admin"
                  ? "Review property approvals, platform activity, and user accounts."
                  : "Track your rental inquiries, scheduled visits, and saved homes."}
              </p>
            </div>

            {user?.role === "owner" && (
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  to="/add-property"
                  className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-xs"
                >
                  <Plus className="w-4 h-4" /> Add New Property
                </Link>
                <Link
                  to="/my-listings"
                  className="inline-flex items-center gap-2 bg-white border border-stone-200 hover:bg-stone-50 text-slate-800 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-xs"
                >
                  <ExternalLink className="w-4 h-4" /> Manage My Listings
                </Link>
              </div>
            )}
          </div>

          {/* Horizontal Tab Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pt-6 -mb-px">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                    active
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-transparent text-slate-600 border-transparent hover:text-slate-900 hover:bg-stone-100/80"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                  {typeof tab.count === "number" && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                        active
                          ? "bg-emerald-600 text-white"
                          : "bg-stone-200/80 text-slate-700"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {activeTab === "overview" && (
          <div className="space-y-8">
            {user?.role === "owner" ? (
              <>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Owner Portfolio &amp; Operations Overview
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Real-time snapshot across your listings, inquiries, and upcoming visits.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                  <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Total Properties
                      </p>
                      <span className="w-8 h-8 rounded-lg bg-stone-100 text-slate-700 flex items-center justify-center">
                        <Building2 className="w-4 h-4" />
                      </span>
                    </div>
                    <h3 className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
                      {data.ownerStats?.totalProperties ?? data.properties.length}
                    </h3>
                    <p className="text-xs text-slate-500 mt-2">
                      {data.ownerStats?.approvedProperties ??
                        data.properties.filter((p) => p.isApproved).length}{" "}
                      Approved &middot;{" "}
                      {data.ownerStats?.pendingApprovalProperties ??
                        data.properties.filter((p) => !p.isApproved).length}{" "}
                      Pending
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Available Units
                      </p>
                      <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                        <CheckCircle className="w-4 h-4" />
                      </span>
                    </div>
                    <h3 className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
                      {data.ownerStats?.availableProperties ??
                        data.properties.filter(
                          (p) => p.availabilityStatus === "available"
                        ).length}
                    </h3>
                    <p className="text-xs text-emerald-700 font-medium mt-2">
                      Ready for tenants
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Rented Units
                      </p>
                      <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                        <KeyRound className="w-4 h-4" />
                      </span>
                    </div>
                    <h3 className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
                      {data.ownerStats?.rentedProperties ??
                        data.properties.filter(
                          (p) => p.availabilityStatus === "rented"
                        ).length}
                    </h3>
                    <p className="text-xs text-slate-500 mt-2">
                      Currently occupied
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Pending Inquiries
                      </p>
                      <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                        <MessageSquare className="w-4 h-4" />
                      </span>
                    </div>
                    <h3 className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
                      {data.ownerStats?.pendingInquiries ??
                        data.inquiries.filter((i) => i.status === "pending")
                          .length}
                    </h3>
                    <p className="text-xs text-slate-500 mt-2">
                      {data.ownerStats?.totalInquiries ?? data.inquiries.length}{" "}
                      Total Inquiries
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Scheduled Visits
                      </p>
                      <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                        <Calendar className="w-4 h-4" />
                      </span>
                    </div>
                    <h3 className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
                      {data.ownerStats?.scheduledVisits ?? 0}
                    </h3>
                    <p className="text-xs text-slate-500 mt-2">
                      Upcoming &amp; pending
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Total Inquiries
                    </p>
                    <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                      <MessageSquare className="w-4 h-4" />
                    </span>
                  </div>
                  <h3 className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
                    {data.inquiries.length}
                  </h3>
                </div>

                {user?.role === "tenant" ? (
                  <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Saved Favorites
                      </p>
                      <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                        <Heart className="w-4 h-4" />
                      </span>
                    </div>
                    <h3 className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
                      {data.favorites.length}
                    </h3>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Total Listings
                      </p>
                      <span className="w-8 h-8 rounded-lg bg-stone-100 text-slate-700 flex items-center justify-center">
                        <Home className="w-4 h-4" />
                      </span>
                    </div>
                    <h3 className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
                      {data.properties.length}
                    </h3>
                  </div>
                )}

                <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Pending Tasks
                    </p>
                    <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                      <Clock className="w-4 h-4" />
                    </span>
                  </div>
                  <h3 className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
                    {user?.role === "admin"
                      ? data.properties.filter((p) => !p.isApproved).length
                      : data.inquiries.filter((i) => i.status === "pending")
                          .length}
                  </h3>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-stone-200/90 p-6 shadow-xs">
              <h3 className="text-lg font-bold text-slate-900">
                Recent Activity
              </h3>
              <p className="text-sm text-slate-600 mt-1.5">
                {user?.role === "tenant"
                  ? `You have ${data.favorites.length} saved properties, ${data.inquiries.length} inquiries, and ${data.visits.length} property visits.`
                  : `You currently manage ${data.properties.length} listings with ${data.inquiries.length} inquiries and ${data.visits.length} visit records.`}
              </p>
            </div>
          </div>
        )}

        {activeTab === "favorites" && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">
              My Favorite Properties
            </h2>
            {data.favorites.length === 0 ? (
              <div className="bg-white rounded-3xl border border-dashed border-stone-300 py-16 px-6 text-center">
                <Heart className="w-12 h-12 mx-auto text-stone-300 mb-3" />
                <p className="text-slate-600 font-medium">No favorites yet.</p>
                <Link
                  to="/properties"
                  className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-all"
                >
                  Explore Homes
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.favorites.map((prop) => (
                  <PropertyCard key={prop._id} property={prop} />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "properties" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">
                Property Management
              </h2>
              {user?.role === "owner" && (
                <Link
                  to="/my-listings"
                  className="text-sm font-semibold text-emerald-700 hover:underline"
                >
                  Open Full Listings Manager &rarr;
                </Link>
              )}
            </div>
            <div className="grid gap-4">
              {data.properties.map((prop) => (
                <div
                  key={prop._id}
                  className="bg-white p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-stone-200/90 shadow-xs"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={prop.images?.[0]}
                      className="w-16 h-16 rounded-xl object-cover bg-stone-100"
                      alt={prop.title}
                    />
                    <div>
                      <h4 className="font-bold text-slate-900">{prop.title}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {prop.location}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            prop.isApproved
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {prop.isApproved ? "Approved" : "Pending Approval"}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            prop.availabilityStatus === "rented"
                              ? "bg-stone-100 text-slate-700 border border-stone-200"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}
                        >
                          {prop.availabilityStatus || "available"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {user?.role === "admin" && !prop.isApproved && (
                      <button
                        type="button"
                        onClick={() => handleApprove(prop._id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteProperty(prop._id)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                      title="Delete Listing"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "inquiries" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">
                {user?.role === "owner"
                  ? "Tenant Inquiries"
                  : "My Rental Inquiries"}
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                {data.inquiries.length}{" "}
                {data.inquiries.length === 1 ? "inquiry" : "inquiries"}
              </span>
            </div>

            {data.inquiries.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-stone-300">
                <MessageSquare className="w-12 h-12 mx-auto text-stone-300 mb-2" />
                <p className="text-slate-500">No inquiries yet.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {data.inquiries.map((inq) => {
                  const propertyTitle =
                    inq.propertyTitle ||
                    inq.propertyId?.title ||
                    "Property Inquiry";
                  const formattedMoveIn = inq.moveInDate
                    ? formatDateDDMMYYYY(inq.moveInDate)
                    : null;
                  const isUpdating = updatingInquiryId === inq._id;

                  return (
                    <div
                      key={inq._id || inq.id}
                      className="bg-white p-6 rounded-2xl border border-stone-200/90 shadow-xs space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div className="flex items-start gap-4">
                          <div className="bg-emerald-50 border border-emerald-200/70 p-3 rounded-xl text-emerald-700 shrink-0">
                            <MessageSquare className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900">
                              {propertyTitle}
                            </h4>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {inq.propertyLocation ||
                              inq.propertyId?.location ? (
                                <span>
                                  {inq.propertyLocation ||
                                    inq.propertyId?.location}{" "}
                                  &middot;{" "}
                                </span>
                              ) : null}
                              Sent on{" "}
                              {formatDateDDMMYYYY(inq.createdAt)}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`self-start px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide ${getStatusBadgeClass(
                            inq.status
                          )}`}
                        >
                          {inq.status || "pending"}
                        </span>
                      </div>

                      {/* Screening Metadata Badges */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-100 text-slate-700 font-semibold capitalize">
                          <Users className="w-3.5 h-3.5 text-slate-500" />
                          {inq.tenantType === "bachelor"
                            ? "Bachelor"
                            : "Family"}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-100 text-slate-700 font-semibold">
                          {inq.occupantsCount || 1}{" "}
                          {(inq.occupantsCount || 1) === 1
                            ? "Occupant"
                            : "Occupants"}
                        </span>
                        {formattedMoveIn && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 font-semibold">
                            <Calendar className="w-3.5 h-3.5" />
                            Move-in: {formattedMoveIn}
                          </span>
                        )}
                        {inq.occupation && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-100 text-slate-700 font-semibold">
                            <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                            {inq.occupation}
                          </span>
                        )}
                      </div>

                      {/* Inquiry Message */}
                      {inq.message && (
                        <p className="text-sm text-slate-700 bg-stone-50 p-3.5 rounded-xl border border-stone-200/70 leading-relaxed">
                          {inq.message}
                        </p>
                      )}

                      {/* Owner / Admin View */}
                      {(user?.role === "owner" || user?.role === "admin") && (
                        <div className="space-y-3 pt-2 border-t border-stone-100">
                          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                            <span className="font-semibold text-slate-800">
                              Tenant:{" "}
                              {inq.tenantName ||
                                inq.userId?.name ||
                                "Prospective Tenant"}
                            </span>
                            {(inq.tenantEmail || inq.userId?.email) && (
                              <a
                                href={`mailto:${
                                  inq.tenantEmail || inq.userId?.email
                                }`}
                                className="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                              >
                                <Mail className="w-3.5 h-3.5" />
                                {inq.tenantEmail || inq.userId?.email}
                              </a>
                            )}
                            {(inq.tenantPhone || inq.userId?.phone) && (
                              <a
                                href={`tel:${
                                  inq.tenantPhone || inq.userId?.phone
                                }`}
                                className="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                {inq.tenantPhone || inq.userId?.phone}
                              </a>
                            )}
                          </div>

                          {inq.ownerNote && (
                            <p className="text-xs text-slate-700 bg-emerald-50/70 px-3.5 py-2.5 rounded-xl border border-emerald-200/70">
                              <span className="font-semibold text-emerald-900">
                                Your Note:
                              </span>{" "}
                              {inq.ownerNote}
                            </p>
                          )}

                          {inq.status === "pending" && (
                            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                              <input
                                type="text"
                                maxLength={500}
                                placeholder="Optional note for tenant (e.g., Call after 5 PM)..."
                                value={ownerNotes[inq._id] || ""}
                                onChange={(e) =>
                                  setOwnerNotes((prev) => ({
                                    ...prev,
                                    [inq._id]: e.target.value,
                                  }))
                                }
                                className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 outline-none bg-white"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() =>
                                    handleInquiryStatus(inq._id, "accepted")
                                  }
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                >
                                  {isUpdating ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Check className="w-3.5 h-3.5" />
                                  )}
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() =>
                                    handleInquiryStatus(inq._id, "rejected")
                                  }
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-red-50 text-slate-700 hover:text-red-700 border border-stone-200 hover:border-red-200 text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  Reject
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Tenant View */}
                      {user?.role === "tenant" && (
                        <div className="space-y-2.5 pt-2 border-t border-stone-100">
                          {inq.ownerNote && (
                            <p className="text-xs text-slate-700 bg-stone-50 px-3.5 py-2.5 rounded-xl border border-stone-200">
                              <span className="font-semibold text-slate-900">
                                Owner Note:
                              </span>{" "}
                              {inq.ownerNote}
                            </p>
                          )}

                          {inq.status === "accepted" ? (
                            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                              <div>
                                <p className="font-bold text-emerald-900">
                                  Owner Contact Unlocked &mdash;{" "}
                                  {inq.ownerName || "Property Owner"}
                                </p>
                                <p className="text-emerald-700 mt-0.5">
                                  Your inquiry was accepted. You can reach out
                                  directly.
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 font-semibold text-emerald-800">
                                {inq.ownerPhone && (
                                  <a
                                    href={`tel:${inq.ownerPhone}`}
                                    className="inline-flex items-center gap-1 hover:underline"
                                  >
                                    <Phone className="w-3.5 h-3.5" />{" "}
                                    {inq.ownerPhone}
                                  </a>
                                )}
                                {inq.ownerEmail && (
                                  <a
                                    href={`mailto:${inq.ownerEmail}`}
                                    className="inline-flex items-center gap-1 hover:underline"
                                  >
                                    <Mail className="w-3.5 h-3.5" />{" "}
                                    {inq.ownerEmail}
                                  </a>
                                )}
                              </div>
                            </div>
                          ) : inq.status === "pending" ? (
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500 pt-1">
                              <div className="flex items-center gap-1.5">
                                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>
                                  Owner phone &amp; email will unlock once{" "}
                                  <span className="font-semibold text-slate-700">
                                    {inq.ownerName || "the owner"}
                                  </span>{" "}
                                  accepts your inquiry.
                                </span>
                              </div>
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => handleCancelInquiry(inq._id || inq.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-red-50 text-slate-600 hover:text-red-700 border border-stone-200 hover:border-red-200 text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 self-start sm:self-auto shrink-0"
                              >
                                {isUpdating ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <X className="w-3.5 h-3.5" />
                                )}
                                Withdraw Inquiry
                              </button>
                            </div>
                          ) : null}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "visits" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">
                {user?.role === "owner"
                  ? "Scheduled Property Visits"
                  : "My Property Visits"}
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                {data.visits.length}{" "}
                {data.visits.length === 1 ? "visit" : "visits"}
              </span>
            </div>

            {data.visits.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-stone-300">
                <Calendar className="w-12 h-12 mx-auto text-stone-300 mb-2" />
                <p className="text-slate-500">
                  No property visits scheduled yet.
                </p>
              </div>
            ) : (
              <div className="grid gap-4">
                {data.visits.map((visit) => {
                  const isUpdating = updatingVisitId === visit._id;
                  const draft = rescheduleDrafts[visit._id] || {
                    open: false,
                    proposedDate: "",
                    proposedTimeSlot: VISIT_TIME_SLOTS[0],
                  };

                  return (
                    <div
                      key={visit._id}
                      className="bg-white p-6 rounded-2xl border border-stone-200/90 shadow-xs space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div className="flex items-start gap-4">
                          <div className="bg-emerald-50 border border-emerald-200/70 p-3 rounded-xl text-emerald-700 shrink-0">
                            <Calendar className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900">
                              {visit.propertyId?.title || "Property Visit"}
                            </h4>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {visit.propertyId?.location ? (
                                <span>{visit.propertyId.location} &middot; </span>
                              ) : null}
                              Requested:{" "}
                              {formatDateDDMMYYYY(
                                visit.requestedDate
                              )}{" "}
                              &middot; {visit.timeSlot}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`self-start px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide ${getStatusBadgeClass(
                            visit.status
                          )}`}
                        >
                          {visit.status}
                        </span>
                      </div>

                      {visit.ownerNote && (
                        <p className="text-xs text-slate-700 bg-stone-50 px-3.5 py-2.5 rounded-xl border border-stone-200">
                          <span className="font-semibold text-slate-900">
                            Owner Note:
                          </span>{" "}
                          {visit.ownerNote}
                        </p>
                      )}

                      {/* Owner / Admin View */}
                      {(user?.role === "owner" || user?.role === "admin") && (
                        <div className="space-y-3 pt-2 border-t border-stone-100">
                          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                            <span className="font-semibold text-slate-800">
                              Tenant:{" "}
                              {visit.tenantId?.name || "Prospective Tenant"}
                            </span>
                            {visit.tenantId?.email && (
                              <a
                                href={`mailto:${visit.tenantId.email}`}
                                className="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                              >
                                <Mail className="w-3.5 h-3.5" />{" "}
                                {visit.tenantId.email}
                              </a>
                            )}
                            {visit.tenantId?.phone && (
                              <a
                                href={`tel:${visit.tenantId.phone}`}
                                className="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                              >
                                <Phone className="w-3.5 h-3.5" />{" "}
                                {visit.tenantId.phone}
                              </a>
                            )}
                          </div>

                          {visit.status === "rescheduled" &&
                            visit.proposedDate && (
                              <p className="text-xs text-amber-800 bg-amber-50 px-3.5 py-2 rounded-xl border border-amber-200">
                                Proposed new slot:{" "}
                                <span className="font-semibold">
                                  {formatDateDDMMYYYY(
                                    visit.proposedDate
                                  )}{" "}
                                  &middot; {visit.proposedTimeSlot}
                                </span>{" "}
                                (awaiting tenant confirmation)
                              </p>
                            )}

                          {["pending", "confirmed"].includes(visit.status) && (
                            <div className="space-y-3 pt-1">
                              <div className="flex flex-col sm:flex-row gap-2.5">
                                <input
                                  type="text"
                                  maxLength={500}
                                  placeholder="Optional owner note (e.g., Gate code or meeting instructions)..."
                                  value={visitNotes[visit._id] || ""}
                                  onChange={(e) =>
                                    setVisitNotes((prev) => ({
                                      ...prev,
                                      [visit._id]: e.target.value,
                                    }))
                                  }
                                  className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 outline-none bg-white"
                                />
                                <div className="flex flex-wrap items-center gap-2">
                                  {visit.status === "pending" && (
                                    <button
                                      type="button"
                                      disabled={isUpdating}
                                      onClick={() =>
                                        handleOwnerVisitAction(
                                          visit._id,
                                          "confirmed"
                                        )
                                      }
                                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                    >
                                      <Check className="w-3.5 h-3.5" /> Confirm
                                    </button>
                                  )}
                                  {visit.status === "confirmed" && (
                                    <button
                                      type="button"
                                      disabled={isUpdating}
                                      onClick={() =>
                                        handleOwnerVisitAction(
                                          visit._id,
                                          "completed"
                                        )
                                      }
                                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                    >
                                      <CheckCircle className="w-3.5 h-3.5" />{" "}
                                      Mark Completed
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() =>
                                      setRescheduleDrafts((prev) => ({
                                        ...prev,
                                        [visit._id]: {
                                          open: !draft.open,
                                          proposedDate:
                                            draft.proposedDate || "",
                                          proposedTimeSlot:
                                            draft.proposedTimeSlot ||
                                            VISIT_TIME_SLOTS[0],
                                        },
                                      }))
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                  >
                                    <Clock className="w-3.5 h-3.5" /> Reschedule
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() =>
                                      handleOwnerVisitAction(
                                        visit._id,
                                        "rejected"
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-red-50 text-slate-700 hover:text-red-700 border border-stone-200 hover:border-red-200 text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" /> Reject
                                  </button>
                                </div>
                              </div>

                              {draft.open && (
                                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                                  <div className="flex-1">
                                    <DatePickerField
                                      label="Proposed Date"
                                      minDate={getTodayDateString()}
                                      value={draft.proposedDate}
                                      onChange={(val) =>
                                        setRescheduleDrafts((prev) => ({
                                          ...prev,
                                          [visit._id]: {
                                            ...draft,
                                            proposedDate: val,
                                          },
                                        }))
                                      }
                                    />
                                  </div>
                                  <div className="flex-1">
                                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                      Proposed Time Slot
                                    </label>
                                    <select
                                      value={draft.proposedTimeSlot}
                                      onChange={(e) =>
                                        setRescheduleDrafts((prev) => ({
                                          ...prev,
                                          [visit._id]: {
                                            ...draft,
                                            proposedTimeSlot: e.target.value,
                                          },
                                        }))
                                      }
                                      className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 bg-white outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                                    >
                                      {VISIT_TIME_SLOTS.map((slot) => (
                                        <option key={slot} value={slot}>
                                          {slot}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={isUpdating}
                                      onClick={() =>
                                        handleOwnerVisitAction(
                                          visit._id,
                                          "rescheduled"
                                        )
                                      }
                                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                    >
                                      {isUpdating ? "Saving..." : "Send Proposal"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRescheduleDrafts((prev) => ({
                                          ...prev,
                                          [visit._id]: { ...draft, open: false },
                                        }))
                                      }
                                      className="px-3 py-2 rounded-xl bg-white border border-stone-200 text-slate-600 text-xs font-semibold hover:bg-stone-100 cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Tenant View */}
                      {user?.role === "tenant" && (
                        <div className="space-y-3 pt-2 border-t border-stone-100">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <p className="text-xs text-slate-500">
                              Owner:{" "}
                              <span className="font-semibold text-slate-700">
                                {visit.ownerId?.name || "Property Owner"}
                              </span>
                            </p>

                            {["pending", "rescheduled"].includes(visit.status) && (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => handleCancelVisit(visit._id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-red-50 text-slate-600 hover:text-red-700 border border-stone-200 hover:border-red-200 text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 self-start sm:self-auto shrink-0"
                              >
                                {isUpdating ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <X className="w-3.5 h-3.5" />
                                )}
                                Cancel Visit
                              </button>
                            )}
                          </div>

                          {visit.status === "rescheduled" &&
                            visit.proposedDate && (
                              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <div>
                                  <p className="text-xs font-bold text-amber-900">
                                    Owner Proposed a New Visit Time
                                  </p>
                                  <p className="text-xs text-amber-800 mt-0.5">
                                    {formatDateDDMMYYYY(
                                      visit.proposedDate
                                    )}{" "}
                                    &middot; {visit.proposedTimeSlot}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() =>
                                      handleTenantVisitRespond(
                                        visit._id,
                                        "accept"
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" /> Accept New
                                    Time
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() =>
                                      handleTenantVisitRespond(
                                        visit._id,
                                        "decline"
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 border border-stone-200 hover:border-red-200 text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" /> Decline
                                  </button>
                                </div>
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "users" && user?.role === "admin" && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">
              Registered Users
            </h2>
            <div className="overflow-x-auto bg-white rounded-2xl border border-stone-200/90 shadow-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-stone-50 text-slate-500 text-xs uppercase tracking-wider border-b border-stone-200/80">
                    <th className="p-4 font-semibold">Name</th>
                    <th className="p-4 font-semibold">Email</th>
                    <th className="p-4 font-semibold">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {data.users.map((u) => (
                    <tr key={u._id} className="hover:bg-stone-50/70">
                      <td className="p-4 font-semibold text-slate-900">
                        {u.name}
                      </td>
                      <td className="p-4 text-slate-600">{u.email}</td>
                      <td className="p-4">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-stone-100 text-slate-700 border border-stone-200">
                          {u.role}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
