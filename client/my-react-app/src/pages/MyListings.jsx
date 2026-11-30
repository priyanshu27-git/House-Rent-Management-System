import React, { useEffect, useState } from "react";
import API from "../api";
import { Link } from "react-router-dom";
import {
  Home,
  MapPin,
  Trash2,
  CheckCircle,
  Clock,
  Loader2,
  Plus,
  ExternalLink,
  Edit,
  Building2,
  Share2,
  Check,
} from "lucide-react";
import { formatINR } from "../utils/formatters";

const MyListings = () => {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingIds, setTogglingIds] = useState({});
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    fetchMyListings();
  }, []);

  const handleShareLink = (e, propId) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/properties/${propId}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(propId);
      setTimeout(() => {
        setCopiedId((curr) => (curr === propId ? null : curr));
      }, 2000);
    });
  };

  const fetchMyListings = async () => {
    try {
      const res = await API.get("/api/properties/my-listings", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setListings(res.data);
    } catch (err) {
      console.error("Failed to fetch listings", err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAvailability = async (e, prop) => {
    e.preventDefault();
    e.stopPropagation();

    if (togglingIds[prop._id]) return;

    const previousStatus = prop.availabilityStatus || "available";
    const nextStatus = previousStatus === "rented" ? "available" : "rented";

    setTogglingIds((prev) => ({ ...prev, [prop._id]: true }));
    setListings((prev) =>
      prev.map((item) =>
        item._id === prop._id
          ? { ...item, availabilityStatus: nextStatus }
          : item
      )
    );

    try {
      const res = await API.patch(
        `/api/properties/${prop._id}/availability`,
        { availabilityStatus: nextStatus },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );

      if (res.data?.property?.availabilityStatus) {
        setListings((prev) =>
          prev.map((item) =>
            item._id === prop._id
              ? {
                  ...item,
                  availabilityStatus: res.data.property.availabilityStatus,
                }
              : item
          )
        );
      }
    } catch (err) {
      setListings((prev) =>
        prev.map((item) =>
          item._id === prop._id
            ? { ...item, availabilityStatus: previousStatus }
            : item
        )
      );
      alert(
        err.response?.data?.message || "Failed to update availability status"
      );
    } finally {
      setTogglingIds((prev) => ({ ...prev, [prop._id]: false }));
    }
  };

  const handleDelete = async (e, id) => {
    // Prevent the click from triggering the Link navigation
    e.preventDefault();
    e.stopPropagation();

    if (
      !window.confirm("Delete this property and all its images from Supabase?")
    )
      return;
    try {
      await API.delete(`/api/properties/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setListings(listings.filter((p) => p._id !== id));
      alert("Deleted successfully!");
    } catch (err) {
      alert("Delete failed");
    }
  };

  return (
    <div className="bg-[#FAFAF9] min-h-screen pb-20">
      {/* Page Header */}
      <div className="bg-white border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Owner Inventory
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
              My Rental Listings
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Toggle unit availability in one click or update specs without losing control.
            </p>
          </div>

          <Link
            to="/add-property"
            className="self-start sm:self-auto inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-xs"
          >
            <Plus className="w-4 h-4" /> Add New Property
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden animate-pulse"
              >
                <div className="h-52 bg-stone-200/70" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-3/4 bg-stone-200/80 rounded-lg" />
                  <div className="h-4 w-1/2 bg-stone-200/60 rounded-lg" />
                  <div className="h-6 w-24 bg-stone-200/70 rounded-lg mt-2" />
                </div>
                <div className="px-5 py-4 border-t border-stone-100 flex justify-between">
                  <div className="h-6 w-36 bg-stone-200/60 rounded-full" />
                  <div className="h-6 w-16 bg-stone-200/60 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="bg-white p-16 text-center rounded-3xl border border-dashed border-stone-300 max-w-2xl mx-auto">
            <Home className="w-14 h-14 mx-auto text-stone-300 mb-3" />
            <h2 className="text-lg font-bold text-slate-900">
              You haven&apos;t added any properties yet
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Create your first listing to start screening verified tenant inquiries.
            </p>
            <Link
              to="/add-property"
              className="mt-6 inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add New Property
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((prop) => (
              <div
                key={prop._id}
                className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
              >
                {/* Property card link */}
                <Link to={`/properties/${prop._id}`} className="block">
                  <div className="relative h-52 overflow-hidden bg-stone-100">
                    {prop.images?.[0] ? (
                      <img
                        src={prop.images[0]}
                        alt={prop.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-300">
                        <Building2 className="w-10 h-10" />
                      </div>
                    )}

                    <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-slate-800 text-xs font-semibold px-2.5 py-1 rounded-full shadow-xs">
                      {prop.propertyType || "Apartment"}
                    </div>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="text-lg font-bold truncate text-slate-900 group-hover:text-emerald-700 transition-colors">
                        {prop.title}
                      </h3>
                      <ExternalLink className="w-4 h-4 text-stone-400 group-hover:text-emerald-600 shrink-0 mt-1" />
                    </div>

                    <p className="text-slate-500 flex items-center gap-1.5 text-sm">
                      <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="truncate">{prop.location}</span>
                    </p>

                    <div className="pt-3 border-t border-stone-100 flex items-baseline gap-1">
                      <span className="text-xl font-extrabold text-slate-900 tabular-nums">
                        {formatINR(prop.price)}
                      </span>
                      <span className="text-xs text-slate-500">/mo</span>
                    </div>
                  </div>
                </Link>

                {/* Status pills & separate Edit/Delete actions (strictly outside Link) */}
                <div className="px-5 py-4 border-t border-stone-100 bg-stone-50/40 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        prop.isApproved
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {prop.isApproved ? (
                        <CheckCircle className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {prop.isApproved ? "Approved" : "Pending Approval"}
                    </span>

                    <button
                      type="button"
                      disabled={Boolean(togglingIds[prop._id])}
                      onClick={(e) => handleToggleAvailability(e, prop)}
                      title={
                        prop.availabilityStatus === "rented"
                          ? "Mark as Available"
                          : "Mark as Rented"
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                        prop.availabilityStatus === "rented"
                          ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                      }`}
                    >
                      {togglingIds[prop._id] ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <span
                          className={`w-2 h-2 rounded-full ${
                            prop.availabilityStatus === "rented"
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          }`}
                        />
                      )}
                      {prop.availabilityStatus === "rented"
                        ? "Rented"
                        : "Available"}
                    </button>
                  </div>

                  {/* Actions: Share, Edit, Delete */}
                  <div className="flex items-center gap-1.5">
                    {prop.isApproved && (
                      <button
                        type="button"
                        onClick={(e) => handleShareLink(e, prop._id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                          copiedId === prop._id
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-white hover:bg-stone-100 text-slate-600 hover:text-slate-900 border-stone-200"
                        }`}
                        title="Share Listing Link"
                      >
                        {copiedId === prop._id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Link Copied</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3.5 h-3.5 text-slate-500" />
                            <span>Share Link</span>
                          </>
                        )}
                      </button>
                    )}

                    <Link
                      to={`/edit-property/${prop._id}`}
                      className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl transition-all"
                      title="Edit Listing"
                    >
                      <Edit className="w-4 h-4" />
                    </Link>

                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, prop._id)}
                      className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
                      title="Delete Listing"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyListings;
