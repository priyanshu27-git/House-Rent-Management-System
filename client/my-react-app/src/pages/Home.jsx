import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api";
import { useAuth } from "../Context/AuthContext";
import PropertyCard from "../components/PropertyCard";
import {
  Search,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Users,
  ToggleRight,
  Home as HomeIcon,
  Building2,
  CheckCircle2,
} from "lucide-react";

const Home = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchLocation, setSearchLocation] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [recentProperties, setRecentProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecent = async () => {
      try {
        const res = await API.get("/api/properties");
        setRecentProperties((res.data || []).slice(0, 3));
      } catch (err) {
        console.error("Error fetching properties for home:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchRecent();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchLocation.trim()) params.set("location", searchLocation.trim());
    if (propertyType) params.set("type", propertyType);
    const qs = params.toString();
    navigate(qs ? `/properties?${qs}` : "/properties");
  };

  return (
    <div className="bg-[#FAFAF9] text-slate-900 pb-24">
      {/* --- WARM EDITORIAL HERO SECTION --- */}
      <section className="relative overflow-hidden bg-[#FAFAF9] border-b border-stone-200/80">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 50% -10%, rgba(5, 150, 105, 0.09), transparent 70%), radial-gradient(ellipse 50% 40% at 85% 20%, rgba(214, 211, 209, 0.35), transparent 65%)",
          }}
        />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 sm:pt-24 sm:pb-24 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-semibold tracking-wide mb-7">
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            Privacy-First Rental Management &bull; Built for Tier-2 Cities
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1] max-w-4xl mx-auto">
            Rent Out Your Property Without{" "}
            <span className="text-emerald-600">Spam Calls</span> or Broker Hassle.
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Screen verified family &amp; bachelor inquiries before sharing your phone
            number, control availability with one click, and help tenants find
            transparent, genuinely available homes.
          </p>

          {/* Integrated Search Card */}
          <form
            onSubmit={handleSearchSubmit}
            className="mt-10 max-w-3xl mx-auto bg-white rounded-2xl border border-stone-200/90 shadow-sm p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="flex-1 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200/60 focus-within:border-emerald-500 focus-within:bg-white transition-all">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
              <input
                type="text"
                placeholder="Search locality or city..."
                value={searchLocation}
                onChange={(e) => setSearchLocation(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
              />
            </div>

            <div className="sm:w-44">
              <select
                aria-label="Property type"
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200/60 text-sm text-slate-800 outline-none focus:border-emerald-500 focus:bg-white transition-all"
              >
                <option value="">All Types</option>
                <option value="Apartment">Apartment</option>
                <option value="House">House</option>
                <option value="Villa">Villa</option>
                <option value="Studio">Studio</option>
              </select>
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
            >
              <Search className="w-4 h-4" />
              Search Homes
            </button>
          </form>

          {/* Secondary CTA Row */}
          <div className="mt-6 flex items-center justify-center">
            <Link
              to={user ? "/add-property" : "/register"}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-emerald-700 transition-colors"
            >
              Own a house or flat?{" "}
              <span className="text-emerald-700 underline underline-offset-4 decoration-emerald-300 hover:decoration-emerald-600">
                List your property free &rarr;
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* --- 3-CARD PRIVACY & CONTROL BENTO STRIP --- */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs hover:shadow-sm transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              Zero Public Phone Leaks
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Your contact details stay hidden until you review and accept a
              tenant&apos;s inquiry.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs hover:shadow-sm transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center mb-4">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              Structured Tenant Screening
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              See family/bachelor status, occupant count, occupation, and move-in
              date upfront.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs hover:shadow-sm transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center mb-4">
              <ToggleRight className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              One-Click Availability
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Switch units between Available and Rented anytime without losing
              admin approval.
            </p>
          </div>
        </div>
      </section>

      {/* --- FEATURED AVAILABLE HOMES SECTION --- */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Verified &amp; Ready to Move
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Featured Available Homes
            </h2>
          </div>
          <Link
            to="/properties"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 hover:underline underline-offset-4"
          >
            Explore All Listings <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden animate-pulse"
              >
                <div className="h-64 bg-stone-200/70" />
                <div className="p-6 space-y-4">
                  <div className="h-5 w-3/4 bg-stone-200/80 rounded-lg" />
                  <div className="h-4 w-1/2 bg-stone-200/60 rounded-lg" />
                  <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
                    <div className="h-6 w-24 bg-stone-200/80 rounded-lg" />
                    <div className="h-10 w-10 bg-stone-200/70 rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : recentProperties.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-stone-300 p-14 text-center">
            <HomeIcon className="w-12 h-12 mx-auto text-stone-300 mb-3" />
            <h3 className="text-lg font-bold text-slate-800">
              No available homes listed right now
            </h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Check back soon or browse all filters on the Explore page.
            </p>
            <Link
              to="/properties"
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-all"
            >
              Browse Properties <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {recentProperties.map((prop) => (
              <PropertyCard key={prop._id} property={prop} />
            ))}
          </div>
        )}
      </section>

      {/* --- HOW HOUSEHUNT WORKS (DUAL BENTO CARDS) --- */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Simple, Transparent Workflow
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            How HouseHunt Works
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* For Property Owners */}
          <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-10 border border-slate-800 shadow-sm">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-semibold mb-6">
              <Building2 className="w-3.5 h-3.5" /> For Property Owners
            </div>
            <h3 className="text-2xl font-bold mb-6">
              Full Control Over Your Rental
            </h3>
            <ol className="space-y-5">
              <li className="flex items-start gap-4">
                <span className="w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  <p className="font-semibold text-white">List with clear specs</p>
                  <p className="text-sm text-slate-400 mt-0.5">
                    Add bedrooms, furnishing, and family/bachelor preferences so
                    only matching tenants apply.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  <p className="font-semibold text-white">
                    Screen inquiries privately
                  </p>
                  <p className="text-sm text-slate-400 mt-0.5">
                    Review tenant profile details first; your phone and email
                    unlock only when you accept.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <div>
                  <p className="font-semibold text-white">
                    Schedule visits &amp; mark rented
                  </p>
                  <p className="text-sm text-slate-400 mt-0.5">
                    Confirm or reschedule visit slots without conflicts, and toggle
                    your unit to Rented in one click.
                  </p>
                </div>
              </li>
            </ol>
          </div>

          {/* For Tenants */}
          <div className="bg-white text-slate-900 rounded-3xl p-8 sm:p-10 border border-stone-200/90 shadow-xs">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-xs font-semibold mb-6">
              <CheckCircle2 className="w-3.5 h-3.5" /> For Tenants
            </div>
            <h3 className="text-2xl font-bold mb-6">
              Find Genuinely Available Homes
            </h3>
            <ol className="space-y-5">
              <li className="flex items-start gap-4">
                <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  <p className="font-semibold text-slate-900">
                    Filter genuinely available homes
                  </p>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Browse verified, currently available rentals filtered by
                    locality, furnishing, and tenant preference.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  <p className="font-semibold text-slate-900">
                    Send structured profile inquiry
                  </p>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Share your move-in date, occupant count, and occupation in one
                    clean submission.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <div>
                  <p className="font-semibold text-slate-900">
                    Unlock owner contact &amp; book visit
                  </p>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Get direct owner phone/email once accepted and coordinate
                    property visits right from your dashboard.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
