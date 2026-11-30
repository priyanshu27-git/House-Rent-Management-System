import React, { useState } from "react";
import API from "../api";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../Context/AuthContext";
import {
  User,
  Mail,
  Lock,
  Phone,
  ArrowRight,
  Loader2,
  Building2,
  Home,
  Search,
} from "lucide-react";

const Register = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "tenant",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await API.post("/api/auth/register", formData);

      const { token, user } = response.data;
      login(token, user);

      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 focus:bg-white outline-none transition-all";

  return (
    <div className="min-h-[85vh] flex items-center justify-center bg-[#FAFAF9] px-4 py-12">
      <div className="bg-white max-w-md w-full p-6 sm:p-8 rounded-2xl border border-stone-200/90 shadow-xs space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-xs">
            <Building2 className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight pt-1">
            Create your account
          </h1>
          <p className="text-sm text-slate-600">
            Join HouseHunt for direct, privacy-first rentals.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 p-3.5 rounded-xl text-xs font-medium text-center border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Tactile Role Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600">
              I want to join as
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: "tenant" })}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  formData.role === "tenant"
                    ? "bg-emerald-50/80 border-emerald-600 ring-2 ring-emerald-500/15"
                    : "bg-white border-stone-200 hover:border-stone-300"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Search
                    className={`w-4 h-4 ${
                      formData.role === "tenant"
                        ? "text-emerald-700"
                        : "text-slate-500"
                    }`}
                  />
                  <span
                    className={`text-sm font-bold ${
                      formData.role === "tenant"
                        ? "text-emerald-900"
                        : "text-slate-800"
                    }`}
                  >
                    Tenant
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                  Browse &amp; inquire on homes
                </p>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: "owner" })}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  formData.role === "owner"
                    ? "bg-emerald-50/80 border-emerald-600 ring-2 ring-emerald-500/15"
                    : "bg-white border-stone-200 hover:border-stone-300"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Home
                    className={`w-4 h-4 ${
                      formData.role === "owner"
                        ? "text-emerald-700"
                        : "text-slate-500"
                    }`}
                  />
                  <span
                    className={`text-sm font-bold ${
                      formData.role === "owner"
                        ? "text-emerald-900"
                        : "text-slate-800"
                    }`}
                  >
                    Owner
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                  List &amp; manage rental properties
                </p>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                required
                className={inputClass}
                placeholder="Full Name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="email"
                required
                className={inputClass}
                placeholder="Email Address"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Phone Number{" "}
              <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="tel"
                className={inputClass}
                placeholder="Phone Number"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="password"
                required
                className={inputClass}
                placeholder="Min 6 characters"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 mt-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                Create Account <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 pt-2 border-t border-stone-100">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-emerald-700 font-semibold hover:underline"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
