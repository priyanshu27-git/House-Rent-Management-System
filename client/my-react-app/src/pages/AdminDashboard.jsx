import React, { useEffect, useState } from "react";
import API from "../api";
import {
  Users,
  Home,
  CheckCircle,
  Clock,
  Trash2,
  Shield,
  MapPin,
  Building2,
} from "lucide-react";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("properties");
  const [users, setUsers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const propsRes = await API.get("/api/admin/properties", config);
      setProperties(propsRes.data);

      const usersRes = await API.get("/api/admin/users", config);
      setUsers(usersRes.data);
    } catch (err) {
      console.error("Fetch error", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- APPROVE PROPERTY ---
  const handleApprove = async (id) => {
    try {
      await API.patch(
        `/api/admin/properties/${id}/approve`,
        {},
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setProperties(
        properties.map((p) => (p._id === id ? { ...p, isApproved: true } : p))
      );
      alert("Property approved successfully!");
    } catch (err) {
      alert("Approval failed");
    }
  };

  // --- DELETE PROPERTY ---
  const handleDeleteProperty = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this property? This will also remove images from storage."
      )
    )
      return;
    try {
      await API.delete(`/api/properties/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setProperties(properties.filter((p) => p._id !== id));
      alert("Property deleted.");
    } catch (err) {
      alert("Delete failed");
    }
  };

  // --- DELETE USER ---
  const handleDeleteUser = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this user? This action cannot be undone."
      )
    )
      return;
    try {
      await API.delete(`/api/admin/users/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setUsers(users.filter((u) => u._id !== id));
      alert("User removed.");
    } catch (err) {
      alert("Failed to delete user.");
    }
  };

  const pendingCount = properties.filter((p) => !p.isApproved).length;
  const approvedCount = properties.filter((p) => p.isApproved).length;

  return (
    <div className="bg-[#FAFAF9] min-h-screen pb-20">
      {/* Page Header */}
      <div className="bg-white border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
              <Shield className="w-3.5 h-3.5" /> Admin Moderation
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
              Admin Control Panel
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Review pending property approvals and manage registered accounts.
            </p>
          </div>

          <div className="inline-flex bg-stone-100 p-1 rounded-xl border border-stone-200/70 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab("properties")}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "properties"
                  ? "bg-white shadow-xs text-emerald-700"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Properties ({properties.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "users"
                  ? "bg-white shadow-xs text-emerald-700"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Users ({users.length})
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Stat Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              {properties.length}
            </h3>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Pending Approvals
              </p>
              <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </span>
            </div>
            <h3 className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
              {pendingCount}
            </h3>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Approved Live
              </p>
              <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CheckCircle className="w-4 h-4" />
              </span>
            </div>
            <h3 className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
              {approvedCount}
            </h3>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Registered Users
              </p>
              <span className="w-8 h-8 rounded-lg bg-stone-100 text-slate-700 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <h3 className="text-3xl font-extrabold text-slate-900 mt-3 tabular-nums">
              {users.length}
            </h3>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4 animate-pulse">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-stone-200/90 p-5 h-28"
              />
            ))}
          </div>
        ) : activeTab === "properties" ? (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Approval Queue &amp; Listings
            </h2>
            {properties.length === 0 ? (
              <div className="bg-white rounded-3xl border border-dashed border-stone-300 p-14 text-center">
                <Building2 className="w-10 h-10 mx-auto text-stone-300 mb-2" />
                <p className="text-sm text-slate-500">No properties found.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {properties.map((prop) => (
                  <div
                    key={prop._id}
                    className="bg-white p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-5 border border-stone-200/90 shadow-xs"
                  >
                    <div className="flex items-center gap-4 w-full md:w-auto">
                      {prop.images?.[0] ? (
                        <img
                          src={prop.images[0]}
                          className="w-24 h-20 rounded-xl object-cover bg-stone-100 shrink-0"
                          alt={prop.title}
                        />
                      ) : (
                        <div className="w-24 h-20 rounded-xl bg-stone-100 flex items-center justify-center text-stone-300 shrink-0">
                          <Building2 className="w-6 h-6" />
                        </div>
                      )}
                      <div>
                        <h3 className="font-bold text-base sm:text-lg text-slate-900 leading-tight">
                          {prop.title}
                        </h3>
                        <p className="text-slate-500 text-xs sm:text-sm flex items-center gap-1 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                          {prop.location}
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {prop.isApproved ? (
                            <span className="bg-emerald-50 text-emerald-700 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-emerald-200 inline-flex items-center gap-1">
                              <CheckCircle className="w-3 h-3" /> Live
                            </span>
                          ) : (
                            <span className="bg-amber-50 text-amber-700 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-amber-200 inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" /> Pending Approval
                            </span>
                          )}
                          <span className="bg-stone-100 text-slate-700 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-stone-200 capitalize">
                            {prop.availabilityStatus || "available"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 w-full md:w-auto border-t md:border-t-0 border-stone-100 pt-3 md:pt-0">
                      {!prop.isApproved && (
                        <button
                          type="button"
                          onClick={() => handleApprove(prop._id)}
                          className="flex-1 md:flex-none bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle className="w-4 h-4" /> Approve
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteProperty(prop._id)}
                        className="p-2.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl border border-stone-200 hover:border-red-200 transition-all cursor-pointer"
                        title="Delete Property"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">User Directory</h2>
            <div className="overflow-x-auto bg-white rounded-2xl border border-stone-200/90 shadow-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-stone-50 text-slate-500 text-xs uppercase tracking-wider border-b border-stone-200/80">
                    <th className="p-4 sm:p-5 font-semibold">User</th>
                    <th className="p-4 sm:p-5 font-semibold">Email</th>
                    <th className="p-4 sm:p-5 font-semibold">Role</th>
                    <th className="p-4 sm:p-5 font-semibold text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {users.map((u) => (
                    <tr
                      key={u._id}
                      className="hover:bg-stone-50/70 transition-colors"
                    >
                      <td className="p-4 sm:p-5 font-semibold text-slate-900">
                        {u.name}
                      </td>
                      <td className="p-4 sm:p-5 text-slate-600">{u.email}</td>
                      <td className="p-4 sm:p-5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${
                            u.role === "admin"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : u.role === "owner"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-stone-100 text-slate-700 border-stone-200"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="p-4 sm:p-5 text-right">
                        {u.role !== "admin" && (
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u._id)}
                            className="text-slate-400 hover:text-red-600 p-2 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
                            title="Delete User"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
