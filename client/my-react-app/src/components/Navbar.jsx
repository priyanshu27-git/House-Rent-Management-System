import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../Context/AuthContext";
import {
  Building2,
  Search,
  Plus,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  List,
  Menu,
  X,
} from "lucide-react";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path;

  const navLinkClass = (path) =>
    `px-3.5 py-2 rounded-xl text-sm transition-all flex items-center gap-2 ${
      isActive(path)
        ? "text-emerald-700 bg-emerald-50/80 font-semibold"
        : "text-slate-600 hover:text-slate-900 hover:bg-stone-100/70 font-medium"
    }`;

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-stone-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center gap-4">
          {/* Brand Mark */}
          <div className="flex items-center gap-3">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5"
            >
              <div className="bg-emerald-600 p-2 rounded-xl shadow-sm">
                <Building2 className="text-white w-5 h-5" />
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900">
                House<span className="text-emerald-600">Hunt</span>
              </span>
            </Link>
            <span className="hidden lg:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
              Owner-First
            </span>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-1.5">
            {user?.role === "owner" && (
              <>
                <Link to="/dashboard" className={navLinkClass("/dashboard")}>
                  <LayoutDashboard className="w-4 h-4" /> Owner Console
                </Link>
                <Link to="/my-listings" className={navLinkClass("/my-listings")}>
                  <List className="w-4 h-4" /> My Listings
                </Link>
                <Link to="/properties" className={navLinkClass("/properties")}>
                  <Search className="w-4 h-4" /> Explore
                </Link>
                <Link
                  to="/add-property"
                  className="ml-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
                >
                  <Plus className="w-4 h-4" /> List Property
                </Link>
              </>
            )}

            {user?.role === "tenant" && (
              <>
                <Link to="/properties" className={navLinkClass("/properties")}>
                  <Search className="w-4 h-4" /> Explore Homes
                </Link>
                <Link to="/dashboard" className={navLinkClass("/dashboard")}>
                  <LayoutDashboard className="w-4 h-4" /> My Dashboard
                </Link>
              </>
            )}

            {user?.role === "admin" && (
              <>
                <Link
                  to="/admin-dashboard"
                  className={navLinkClass("/admin-dashboard")}
                >
                  <ShieldCheck className="w-4 h-4" /> Admin Panel
                </Link>
                <Link to="/properties" className={navLinkClass("/properties")}>
                  <Search className="w-4 h-4" /> Explore
                </Link>
              </>
            )}

            {!user && (
              <>
                <Link to="/properties" className={navLinkClass("/properties")}>
                  <Search className="w-4 h-4" /> Explore Homes
                </Link>
                <Link to="/login" className={navLinkClass("/login")}>
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="ml-2 inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Desktop User Pill & Mobile Toggle */}
          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden md:flex items-center gap-2.5">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-stone-100 rounded-full border border-stone-200/80">
                  <span className="text-sm font-semibold text-slate-800 max-w-[140px] truncate">
                    {user.name}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-white text-slate-700 border border-stone-200">
                    {user.role}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
                  title="Logout"
                  aria-label="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-stone-100 transition-all"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-stone-200/80 bg-white px-4 py-4 space-y-2">
          {user && (
            <div className="flex items-center justify-between px-3 py-2.5 mb-2 rounded-xl bg-stone-100/80 border border-stone-200/80">
              <span className="text-sm font-semibold text-slate-800 truncate">
                {user.name}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-white text-slate-700 border border-stone-200">
                {user.role}
              </span>
            </div>
          )}

          {user?.role === "owner" && (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/dashboard")}
              >
                <LayoutDashboard className="w-4 h-4" /> Owner Console
              </Link>
              <Link
                to="/my-listings"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/my-listings")}
              >
                <List className="w-4 h-4" /> My Listings
              </Link>
              <Link
                to="/properties"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/properties")}
              >
                <Search className="w-4 h-4" /> Explore
              </Link>
              <Link
                to="/add-property"
                onClick={() => setMobileOpen(false)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" /> List Property
              </Link>
            </>
          )}

          {user?.role === "tenant" && (
            <>
              <Link
                to="/properties"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/properties")}
              >
                <Search className="w-4 h-4" /> Explore Homes
              </Link>
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/dashboard")}
              >
                <LayoutDashboard className="w-4 h-4" /> My Dashboard
              </Link>
            </>
          )}

          {user?.role === "admin" && (
            <>
              <Link
                to="/admin-dashboard"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/admin-dashboard")}
              >
                <ShieldCheck className="w-4 h-4" /> Admin Panel
              </Link>
              <Link
                to="/properties"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/properties")}
              >
                <Search className="w-4 h-4" /> Explore
              </Link>
            </>
          )}

          {!user && (
            <>
              <Link
                to="/properties"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/properties")}
              >
                <Search className="w-4 h-4" /> Explore Homes
              </Link>
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/login")}
              >
                Log In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
              >
                Get Started
              </Link>
            </>
          )}

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-all"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
