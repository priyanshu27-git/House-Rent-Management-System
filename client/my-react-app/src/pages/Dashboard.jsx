import React, { useState, useEffect } from "react";
import API from "../api";
import { useAuth } from "../Context/AuthContext";
import { Link } from "react-router-dom";
import { 
  LayoutDashboard, Home, MessageSquare, Users, 
  CheckCircle, Clock, Loader2, Plus, Trash2, MapPin,
  Heart, ShieldCheck, ExternalLink, Calendar, KeyRound,
  Phone, Mail, Briefcase, Check, X, Lock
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

const getVisitBadgeClass = (status) => {
  switch (status) {
    case "confirmed":
      return "bg-green-100 text-green-700";
    case "rescheduled":
      return "bg-purple-100 text-purple-700";
    case "rejected":
      return "bg-red-100 text-red-700";
    case "completed":
      return "bg-blue-100 text-blue-700";
    default:
      return "bg-amber-100 text-amber-700";
  }
};

const getInquiryBadgeClass = (status) => {
  switch (status) {
    case "accepted":
    case "responded":
      return "bg-green-100 text-green-700";
    case "rejected":
      return "bg-red-100 text-red-700";
    case "closed":
      return "bg-neutral-100 text-neutral-600";
    default:
      return "bg-amber-100 text-amber-700";
  }
};

const Dashboard = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [data, setData] = useState({
    inquiries: [],
    visits: [],
    properties: [],
    favorites: [], 
    users: [],
    stats: null,
    ownerStats: null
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
        // FIX: Pointing to the consolidated route in favorite.js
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
      await API.patch(`/api/admin/properties/${id}/approve`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      fetchData();
    } catch (err) { alert("Approval failed"); }
  };

  const handleSearch = () => {
  if (searchQuery.trim()) {
    // Navigate to explore page with the search term as a query param
    window.location.href = `/properties?location=${searchQuery}`;
  }
};

  const handleDeleteProperty = async (id) => {
    if (!window.confirm("Delete this listing?")) return;
    try {
      await API.delete(`/api/properties/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      fetchData();
    } catch (err) { alert("Delete failed"); }
  };

  const handleInquiryStatus = async (inquiryId, status) => {
    if (updatingInquiryId) return;
    setUpdatingInquiryId(inquiryId);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const noteText = ownerNotes[inquiryId]?.trim();
      const payload = noteText ? { status, ownerNote: noteText } : { status };

      const res = await API.patch(`/api/inquiries/${inquiryId}`, payload, config);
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
            pendingInquiries: Math.max(0, (prev.ownerStats.pendingInquiries || 0) - 1),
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
      alert(err.response?.data?.message || "Failed to respond to rescheduled visit");
    } finally {
      setUpdatingVisitId(null);
    }
  };

  if (loading) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Loader2 className="w-10 h-10 text-green-600 animate-spin" />
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* SIDEBAR */}
        <aside className="w-full md:w-64 space-y-2">
          <div className="p-6 bg-green-600 rounded-3xl text-white mb-6 shadow-lg shadow-green-100">
            <p className="text-sm opacity-80">Welcome back,</p>
            <h2 className="text-xl font-bold truncate">{user?.name}</h2>
            <p className="text-[10px] mt-2 px-2 py-0.5 bg-white/20 rounded-full inline-block uppercase font-bold tracking-wider">{user?.role}</p>
          </div>
          
          <nav className="space-y-1">
            <button onClick={() => setActiveTab("overview")} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === "overview" ? "bg-green-50 text-green-600 font-bold" : "text-neutral-500 hover:bg-neutral-50"}`}>
              <LayoutDashboard className="w-5 h-5" /> Overview
            </button>
            
            {(user?.role === "owner" || user?.role === "admin") && (
              <button onClick={() => setActiveTab("properties")} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === "properties" ? "bg-green-50 text-green-600 font-bold" : "text-neutral-500 hover:bg-neutral-50"}`}>
                <Home className="w-5 h-5" /> {user?.role === "admin" ? "Manage Listings" : "My Listings"}
              </button>
            )}
            
            <button onClick={() => setActiveTab("inquiries")} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === "inquiries" ? "bg-green-50 text-green-600 font-bold" : "text-neutral-500 hover:bg-neutral-50"}`}>
              <MessageSquare className="w-5 h-5" /> Inquiries
            </button>

            <button onClick={() => setActiveTab("visits")} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === "visits" ? "bg-green-50 text-green-600 font-bold" : "text-neutral-500 hover:bg-neutral-50"}`}>
              <Calendar className="w-5 h-5" /> Visits
            </button>

            {user?.role === "tenant" && (
              <button onClick={() => setActiveTab("favorites")} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === "favorites" ? "bg-green-50 text-green-600 font-bold" : "text-neutral-500 hover:bg-neutral-50"}`}>
                <Heart className="w-5 h-5" /> Favorites
              </button>
            )}

            {user?.role === "admin" && (
              <button onClick={() => setActiveTab("users")} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === "users" ? "bg-green-50 text-green-600 font-bold" : "text-neutral-500 hover:bg-neutral-50"}`}>
                <Users className="w-5 h-5" /> Manage Users
              </button>
            )}
          </nav>
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-1">
          {activeTab === "overview" && (
            <div className="space-y-8">
              {user?.role === "owner" ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-bold text-neutral-900">
                        Owner Portfolio & Operations Overview
                      </h2>
                      <p className="text-sm text-neutral-500 mt-1">
                        Track your property availability, approvals, tenant inquiries, and scheduled visits.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        to="/add-property"
                        className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm"
                      >
                        <Plus className="w-4 h-4" /> Add New Property
                      </Link>
                      <Link
                        to="/my-listings"
                        className="inline-flex items-center gap-2 bg-white border border-neutral-200 hover:bg-neutral-50 text-neutral-800 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm"
                      >
                        <ExternalLink className="w-4 h-4" /> Manage My Listings
                      </Link>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    <div className="glass p-6 rounded-3xl border-l-4 border-blue-500 shadow-sm">
                      <div className="flex items-center justify-between">
                        <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider">
                          Total Properties
                        </p>
                        <Home className="w-5 h-5 text-blue-500" />
                      </div>
                      <h3 className="text-3xl font-black mt-2 text-neutral-800">
                        {data.ownerStats?.totalProperties ?? data.properties.length}
                      </h3>
                      <p className="text-xs text-neutral-500 mt-2">
                        {data.ownerStats?.approvedProperties ?? data.properties.filter((p) => p.isApproved).length} Approved ·{" "}
                        {data.ownerStats?.pendingApprovalProperties ?? data.properties.filter((p) => !p.isApproved).length} Pending Approval
                      </p>
                    </div>

                    <div className="glass p-6 rounded-3xl border-l-4 border-emerald-500 shadow-sm">
                      <div className="flex items-center justify-between">
                        <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider">
                          Available Units
                        </p>
                        <CheckCircle className="w-5 h-5 text-emerald-500" />
                      </div>
                      <h3 className="text-3xl font-black mt-2 text-neutral-800">
                        {data.ownerStats?.availableProperties ??
                          data.properties.filter((p) => p.availabilityStatus === "available").length}
                      </h3>
                      <p className="text-xs text-neutral-500 mt-2">Ready for tenants</p>
                    </div>

                    <div className="glass p-6 rounded-3xl border-l-4 border-amber-500 shadow-sm">
                      <div className="flex items-center justify-between">
                        <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider">
                          Rented Units
                        </p>
                        <KeyRound className="w-5 h-5 text-amber-500" />
                      </div>
                      <h3 className="text-3xl font-black mt-2 text-neutral-800">
                        {data.ownerStats?.rentedProperties ??
                          data.properties.filter((p) => p.availabilityStatus === "rented").length}
                      </h3>
                      <p className="text-xs text-neutral-500 mt-2">Currently occupied</p>
                    </div>

                    <div className="glass p-6 rounded-3xl border-l-4 border-green-500 shadow-sm">
                      <div className="flex items-center justify-between">
                        <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider">
                          Pending Inquiries
                        </p>
                        <MessageSquare className="w-5 h-5 text-green-500" />
                      </div>
                      <h3 className="text-3xl font-black mt-2 text-neutral-800">
                        {data.ownerStats?.pendingInquiries ??
                          data.inquiries.filter((i) => i.status === "pending").length}
                      </h3>
                      <p className="text-xs text-neutral-500 mt-2">
                        {data.ownerStats?.totalInquiries ?? data.inquiries.length} Total Inquiries
                      </p>
                    </div>

                    <div className="glass p-6 rounded-3xl border-l-4 border-purple-500 shadow-sm">
                      <div className="flex items-center justify-between">
                        <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider">
                          Scheduled Visits
                        </p>
                        <Calendar className="w-5 h-5 text-purple-500" />
                      </div>
                      <h3 className="text-3xl font-black mt-2 text-neutral-800">
                        {data.ownerStats?.scheduledVisits ?? 0}
                      </h3>
                      <p className="text-xs text-neutral-500 mt-2">Upcoming & pending</p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="glass p-6 rounded-3xl border-l-4 border-green-500 shadow-sm">
                    <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider">Total Inquiries</p>
                    <h3 className="text-3xl font-black mt-1 text-neutral-800">{data.inquiries.length}</h3>
                  </div>
                  
                  {user?.role === "tenant" ? (
                    <div className="glass p-6 rounded-3xl border-l-4 border-red-500 shadow-sm">
                      <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider">Favorites</p>
                      <h3 className="text-3xl font-black mt-1 text-neutral-800">{data.favorites.length}</h3>
                    </div>
                  ) : (
                    <div className="glass p-6 rounded-3xl border-l-4 border-blue-500 shadow-sm">
                      <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider">Total Listings</p>
                      <h3 className="text-3xl font-black mt-1 text-neutral-800">{data.properties.length}</h3>
                    </div>
                  )}

                  <div className="glass p-6 rounded-3xl border-l-4 border-orange-400 shadow-sm">
                    <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider">Pending Tasks</p>
                    <h3 className="text-3xl font-black mt-1 text-neutral-800">
                      {user?.role === "admin" 
                        ? data.properties.filter(p => !p.isApproved).length 
                        : data.inquiries.filter(i => i.status === "pending").length}
                    </h3>
                  </div>
                </div>
              )}
              
              <div className="glass p-8 rounded-3xl border border-neutral-100">
                <h3 className="text-xl font-bold mb-4">Recent Activity</h3>
                <p className="text-neutral-500 italic text-sm">
                   Welcome back! You have {user?.role === 'tenant' ? `${data.favorites.length} saved properties` : `${data.properties.length} total listings`}.
                </p>
              </div>
            </div>
          )}

          {activeTab === "favorites" && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">My Favorite Properties</h2>
              {data.favorites.length === 0 ? (
                <div className="text-center py-20 glass rounded-3xl">
                  <Heart className="w-12 h-12 mx-auto text-neutral-200 mb-2" />
                  <p className="text-neutral-500">No favorites yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {data.favorites.map(prop => (
                    <PropertyCard key={prop._id} property={prop} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "properties" && (
             <div className="space-y-6">
                <h2 className="text-2xl font-bold">Property Management</h2>
                <div className="grid gap-4">
                   {data.properties.map(prop => (
                      <div key={prop._id} className="glass p-4 rounded-2xl flex items-center justify-between border border-neutral-100">
                         <div className="flex items-center gap-4">
                            <img src={prop.images[0]} className="w-16 h-16 rounded-xl object-cover" alt="" />
                            <div>
                               <h4 className="font-bold">{prop.title}</h4>
                               <p className="text-xs text-neutral-500">{prop.location}</p>
                            </div>
                         </div>
                         <div className="flex gap-2">
                            {user?.role === 'admin' && !prop.isApproved && (
                               <button onClick={() => handleApprove(prop._id)} className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold">Approve</button>
                            )}
                            <button onClick={() => handleDeleteProperty(prop._id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                         </div>
                      </div>
                   ))}
                </div>
             </div>
          )}

          {activeTab === "inquiries" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">
                  {user?.role === "owner" ? "Tenant Inquiries" : "My Rental Inquiries"}
                </h2>
                <span className="text-xs font-semibold text-neutral-500">
                  {data.inquiries.length} {data.inquiries.length === 1 ? "inquiry" : "inquiries"}
                </span>
              </div>

              {data.inquiries.length === 0 ? (
                <div className="text-center py-20 glass rounded-3xl border border-neutral-100">
                  <MessageSquare className="w-12 h-12 mx-auto text-neutral-300 mb-2" />
                  <p className="text-neutral-500">No inquiries yet.</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {data.inquiries.map((inq) => {
                    const propertyTitle =
                      inq.propertyTitle || inq.propertyId?.title || "Property Inquiry";
                    const formattedMoveIn = inq.moveInDate
                      ? new Date(inq.moveInDate).toLocaleDateString()
                      : null;
                    const isUpdating = updatingInquiryId === inq._id;

                    return (
                      <div
                        key={inq._id || inq.id}
                        className="glass p-6 rounded-2xl border border-neutral-100 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                          <div className="flex items-start gap-4">
                            <div className="bg-green-100 p-3 rounded-xl text-green-600 shrink-0">
                              <MessageSquare className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="font-bold text-neutral-900">
                                {propertyTitle}
                              </h4>
                              <p className="text-xs text-neutral-500 mt-0.5">
                                {inq.propertyLocation || inq.propertyId?.location ? (
                                  <span>{inq.propertyLocation || inq.propertyId?.location} · </span>
                                ) : null}
                                Sent on {new Date(inq.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`self-start px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide ${getInquiryBadgeClass(
                              inq.status
                            )}`}
                          >
                            {inq.status || "pending"}
                          </span>
                        </div>

                        {/* Screening Metadata Badges */}
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-700 font-semibold capitalize">
                            <Users className="w-3.5 h-3.5 text-neutral-500" />
                            {inq.tenantType === "bachelor" ? "Bachelor" : "Family"}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-700 font-semibold">
                            {inq.occupantsCount || 1}{" "}
                            {(inq.occupantsCount || 1) === 1 ? "Occupant" : "Occupants"}
                          </span>
                          {formattedMoveIn && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold">
                              <Calendar className="w-3.5 h-3.5" />
                              Move-in: {formattedMoveIn}
                            </span>
                          )}
                          {inq.occupation && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 font-semibold">
                              <Briefcase className="w-3.5 h-3.5" />
                              {inq.occupation}
                            </span>
                          )}
                        </div>

                        {/* Inquiry Message */}
                        {inq.message && (
                          <p className="text-sm text-neutral-700 bg-neutral-50/80 p-3.5 rounded-xl border border-neutral-100 leading-relaxed">
                            {inq.message}
                          </p>
                        )}

                        {/* Owner / Admin View: Tenant Contact & Accept/Reject Controls */}
                        {(user?.role === "owner" || user?.role === "admin") && (
                          <div className="space-y-3 pt-2 border-t border-neutral-100">
                            <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-600">
                              <span className="font-semibold text-neutral-800">
                                Tenant: {inq.tenantName || inq.userId?.name || "Prospective Tenant"}
                              </span>
                              {(inq.tenantEmail || inq.userId?.email) && (
                                <a
                                  href={`mailto:${inq.tenantEmail || inq.userId?.email}`}
                                  className="inline-flex items-center gap-1 text-green-700 hover:underline"
                                >
                                  <Mail className="w-3.5 h-3.5" />
                                  {inq.tenantEmail || inq.userId?.email}
                                </a>
                              )}
                              {(inq.tenantPhone || inq.userId?.phone) && (
                                <a
                                  href={`tel:${inq.tenantPhone || inq.userId?.phone}`}
                                  className="inline-flex items-center gap-1 text-green-700 hover:underline"
                                >
                                  <Phone className="w-3.5 h-3.5" />
                                  {inq.tenantPhone || inq.userId?.phone}
                                </a>
                              )}
                            </div>

                            {inq.ownerNote && (
                              <p className="text-xs text-neutral-600 bg-green-50/60 px-3 py-2 rounded-lg border border-green-100">
                                <span className="font-semibold">Your Note:</span> {inq.ownerNote}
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
                                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-neutral-200 focus:ring-2 focus:ring-green-500 outline-none bg-white"
                                />
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() => handleInquiryStatus(inq._id, "accepted")}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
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
                                    onClick={() => handleInquiryStatus(inq._id, "rejected")}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    Reject
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Tenant View: Owner Note & Unlocked Contact Info */}
                        {user?.role === "tenant" && (
                          <div className="space-y-2.5 pt-2 border-t border-neutral-100">
                            {inq.ownerNote && (
                              <p className="text-xs text-neutral-700 bg-blue-50/70 px-3.5 py-2.5 rounded-xl border border-blue-100">
                                <span className="font-semibold text-blue-900">Owner Note:</span>{" "}
                                {inq.ownerNote}
                              </p>
                            )}

                            {inq.status === "accepted" ? (
                              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                                <div>
                                  <p className="font-bold text-emerald-900">
                                    Owner Contact Unlocked — {inq.ownerName || "Property Owner"}
                                  </p>
                                  <p className="text-emerald-700 mt-0.5">
                                    Your inquiry was accepted. You can reach out directly.
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-3 font-semibold text-emerald-800">
                                  {inq.ownerPhone && (
                                    <a
                                      href={`tel:${inq.ownerPhone}`}
                                      className="inline-flex items-center gap-1 hover:underline"
                                    >
                                      <Phone className="w-3.5 h-3.5" /> {inq.ownerPhone}
                                    </a>
                                  )}
                                  {inq.ownerEmail && (
                                    <a
                                      href={`mailto:${inq.ownerEmail}`}
                                      className="inline-flex items-center gap-1 hover:underline"
                                    >
                                      <Mail className="w-3.5 h-3.5" /> {inq.ownerEmail}
                                    </a>
                                  )}
                                </div>
                              </div>
                            ) : inq.status === "pending" ? (
                              <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                                <Lock className="w-3.5 h-3.5 text-neutral-400" />
                                <span>
                                  Owner phone & email will unlock once{" "}
                                  <span className="font-semibold">
                                    {inq.ownerName || "the owner"}
                                  </span>{" "}
                                  accepts your inquiry.
                                </span>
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
                <h2 className="text-2xl font-bold">
                  {user?.role === "owner" ? "Scheduled Property Visits" : "My Property Visits"}
                </h2>
                <span className="text-xs font-semibold text-neutral-500">
                  {data.visits.length} {data.visits.length === 1 ? "visit" : "visits"}
                </span>
              </div>

              {data.visits.length === 0 ? (
                <div className="text-center py-20 glass rounded-3xl border border-neutral-100">
                  <Calendar className="w-12 h-12 mx-auto text-neutral-300 mb-2" />
                  <p className="text-neutral-500">No property visits scheduled yet.</p>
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
                        className="glass p-6 rounded-2xl border border-neutral-100 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                          <div className="flex items-start gap-4">
                            <div className="bg-purple-100 p-3 rounded-xl text-purple-600 shrink-0">
                              <Calendar className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="font-bold text-neutral-900">
                                {visit.propertyId?.title || "Property Visit"}
                              </h4>
                              <p className="text-xs text-neutral-500 mt-0.5">
                                {visit.propertyId?.location ? (
                                  <span>{visit.propertyId.location} · </span>
                                ) : null}
                                Requested: {new Date(visit.requestedDate).toLocaleDateString()} ·{" "}
                                {visit.timeSlot}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`self-start px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide ${getVisitBadgeClass(
                              visit.status
                            )}`}
                          >
                            {visit.status}
                          </span>
                        </div>

                        {visit.ownerNote && (
                          <p className="text-xs text-neutral-700 bg-blue-50/70 px-3.5 py-2.5 rounded-xl border border-blue-100">
                            <span className="font-semibold text-blue-900">Owner Note:</span>{" "}
                            {visit.ownerNote}
                          </p>
                        )}

                        {/* Owner / Admin View */}
                        {(user?.role === "owner" || user?.role === "admin") && (
                          <div className="space-y-3 pt-2 border-t border-neutral-100">
                            <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-600">
                              <span className="font-semibold text-neutral-800">
                                Tenant: {visit.tenantId?.name || "Prospective Tenant"}
                              </span>
                              {visit.tenantId?.email && (
                                <a
                                  href={`mailto:${visit.tenantId.email}`}
                                  className="inline-flex items-center gap-1 text-green-700 hover:underline"
                                >
                                  <Mail className="w-3.5 h-3.5" /> {visit.tenantId.email}
                                </a>
                              )}
                              {visit.tenantId?.phone && (
                                <a
                                  href={`tel:${visit.tenantId.phone}`}
                                  className="inline-flex items-center gap-1 text-green-700 hover:underline"
                                >
                                  <Phone className="w-3.5 h-3.5" /> {visit.tenantId.phone}
                                </a>
                              )}
                            </div>

                            {visit.status === "rescheduled" && visit.proposedDate && (
                              <p className="text-xs text-purple-800 bg-purple-50 px-3.5 py-2 rounded-xl border border-purple-100">
                                Proposed new slot:{" "}
                                <span className="font-semibold">
                                  {new Date(visit.proposedDate).toLocaleDateString()} ·{" "}
                                  {visit.proposedTimeSlot}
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
                                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-neutral-200 focus:ring-2 focus:ring-green-500 outline-none bg-white"
                                  />
                                  <div className="flex flex-wrap items-center gap-2">
                                    {visit.status === "pending" && (
                                      <button
                                        type="button"
                                        disabled={isUpdating}
                                        onClick={() =>
                                          handleOwnerVisitAction(visit._id, "confirmed")
                                        }
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                      >
                                        <Check className="w-3.5 h-3.5" /> Confirm
                                      </button>
                                    )}
                                    {visit.status === "confirmed" && (
                                      <button
                                        type="button"
                                        disabled={isUpdating}
                                        onClick={() =>
                                          handleOwnerVisitAction(visit._id, "completed")
                                        }
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                      >
                                        <CheckCircle className="w-3.5 h-3.5" /> Mark Completed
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
                                            proposedDate: draft.proposedDate || "",
                                            proposedTimeSlot:
                                              draft.proposedTimeSlot || VISIT_TIME_SLOTS[0],
                                          },
                                        }))
                                      }
                                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                    >
                                      <Clock className="w-3.5 h-3.5" /> Reschedule
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isUpdating}
                                      onClick={() =>
                                        handleOwnerVisitAction(visit._id, "rejected")
                                      }
                                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" /> Reject
                                    </button>
                                  </div>
                                </div>

                                {draft.open && (
                                  <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200 flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                                    <div className="flex-1">
                                      <label className="block text-[11px] font-semibold text-purple-900 mb-1">
                                        Proposed Date
                                      </label>
                                      <input
                                        type="date"
                                        min={getTodayDateString()}
                                        value={draft.proposedDate}
                                        onChange={(e) =>
                                          setRescheduleDrafts((prev) => ({
                                            ...prev,
                                            [visit._id]: {
                                              ...draft,
                                              proposedDate: e.target.value,
                                            },
                                          }))
                                        }
                                        className="w-full px-3 py-2 text-xs rounded-xl border border-purple-200 bg-white outline-none focus:ring-2 focus:ring-purple-400"
                                      />
                                    </div>
                                    <div className="flex-1">
                                      <label className="block text-[11px] font-semibold text-purple-900 mb-1">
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
                                        className="w-full px-3 py-2 text-xs rounded-xl border border-purple-200 bg-white outline-none focus:ring-2 focus:ring-purple-400"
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
                                          handleOwnerVisitAction(visit._id, "rescheduled")
                                        }
                                        className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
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
                                        className="px-3 py-2 rounded-xl bg-white border border-neutral-200 text-neutral-600 text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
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
                          <div className="space-y-3 pt-2 border-t border-neutral-100">
                            <p className="text-xs text-neutral-500">
                              Owner:{" "}
                              <span className="font-semibold text-neutral-700">
                                {visit.ownerId?.name || "Property Owner"}
                              </span>
                            </p>

                            {visit.status === "rescheduled" && visit.proposedDate && (
                              <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <div>
                                  <p className="text-xs font-bold text-purple-900">
                                    Owner Proposed a New Visit Time
                                  </p>
                                  <p className="text-xs text-purple-800 mt-0.5">
                                    {new Date(visit.proposedDate).toLocaleDateString()} ·{" "}
                                    {visit.proposedTimeSlot}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() =>
                                      handleTenantVisitRespond(visit._id, "accept")
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" /> Accept New Time
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() =>
                                      handleTenantVisitRespond(visit._id, "decline")
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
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
        </main>
      </div>
    </div>
  );
};

export default Dashboard;