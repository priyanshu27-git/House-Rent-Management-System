import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import API from "../api";
import PropertyCard from "../components/PropertyCard";
import {
  Search,
  MapPin,
  SlidersHorizontal,
  RotateCcw,
  SearchX,
} from "lucide-react";

const EMPTY_FILTERS = {
  location: "",
  minPrice: "",
  maxPrice: "",
  type: "",
  tenantPreference: "",
  furnishing: "",
};

const Properties = () => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    location: searchParams.get("location") || "",
    minPrice: searchParams.get("minPrice") || "",
    maxPrice: searchParams.get("maxPrice") || "",
    type: searchParams.get("type") || "",
    tenantPreference: searchParams.get("tenantPreference") || "",
    furnishing: searchParams.get("furnishing") || "",
  });

  const fetchProperties = useCallback(async (filtersToApply) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filtersToApply || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null && String(value).trim() !== "") {
          params.set(key, String(value).trim());
        }
      });

      const queryString = params.toString();
      const res = await API.get(
        queryString ? `/api/properties?${queryString}` : "/api/properties"
      );
      setProperties(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const urlFilters = {
      location: searchParams.get("location") || "",
      minPrice: searchParams.get("minPrice") || "",
      maxPrice: searchParams.get("maxPrice") || "",
      type: searchParams.get("type") || "",
      tenantPreference: searchParams.get("tenantPreference") || "",
      furnishing: searchParams.get("furnishing") || "",
    };

    setFilters(urlFilters);
    fetchProperties(urlFilters);
  }, [searchParams, fetchProperties]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    fetchProperties(filters);
  };

  const handleResetFilters = () => {
    setFilters(EMPTY_FILTERS);
    fetchProperties(EMPTY_FILTERS);
  };

  const hasActiveFilters = Object.values(filters).some(
    (val) => String(val).trim() !== ""
  );

  return (
    <div className="bg-[#FAFAF9] min-h-screen pb-20">
      {/* --- PAGE HEADER --- */}
      <div className="bg-white border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Verified Rental Directory
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mt-1">
              Explore Available Rental Homes
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-2xl">
              Every listing shown below is admin-verified and currently available
              for rent.
            </p>
          </div>

          <div className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            {properties.length} Available
          </div>
        </div>
      </div>

      {/* --- MAIN CONTENT --- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* --- ELEVATED FILTER CONSOLE --- */}
        <form
          onSubmit={handleApplyFilters}
          className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" />
            Filter Listings
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
            {/* Location */}
            <div className="sm:col-span-2 lg:col-span-2 space-y-1">
              <label className="block text-[11px] font-semibold text-slate-500">
                Location
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="location"
                  placeholder="City or locality..."
                  value={filters.location}
                  onChange={handleFilterChange}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* Property Type */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-500">
                Property Type
              </label>
              <select
                name="type"
                value={filters.type}
                onChange={handleFilterChange}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-slate-800 outline-none focus:border-emerald-500 focus:bg-white transition-all"
              >
                <option value="">All Types</option>
                <option value="Apartment">Apartment</option>
                <option value="House">House</option>
                <option value="Villa">Villa</option>
                <option value="Studio">Studio</option>
              </select>
            </div>

            {/* Tenant Preference */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-500">
                Tenant Preference
              </label>
              <select
                name="tenantPreference"
                value={filters.tenantPreference}
                onChange={handleFilterChange}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-slate-800 outline-none focus:border-emerald-500 focus:bg-white transition-all"
              >
                <option value="">All Preferences</option>
                <option value="family">Family</option>
                <option value="bachelor">Bachelor</option>
                <option value="any">Any</option>
              </select>
            </div>

            {/* Furnishing */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-500">
                Furnishing
              </label>
              <select
                name="furnishing"
                value={filters.furnishing}
                onChange={handleFilterChange}
                className="w-full px-3 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-slate-800 outline-none focus:border-emerald-500 focus:bg-white transition-all"
              >
                <option value="">All Furnishing</option>
                <option value="unfurnished">Unfurnished</option>
                <option value="semi-furnished">Semi-Furnished</option>
                <option value="furnished">Furnished</option>
              </select>
            </div>

            {/* Price Range */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-500">
                  Min Rent (₹)
                </label>
                <input
                  type="number"
                  name="minPrice"
                  min="0"
                  placeholder="Min ₹"
                  value={filters.minPrice}
                  onChange={handleFilterChange}
                  className="w-full px-2.5 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-500">
                  Max Rent (₹)
                </label>
                <input
                  type="number"
                  name="maxPrice"
                  min="0"
                  placeholder="Max ₹"
                  value={filters.maxPrice}
                  onChange={handleFilterChange}
                  className="w-full px-2.5 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-stone-100">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-stone-100 transition-all cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Filters
              </button>
            )}

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs transition-all cursor-pointer"
            >
              <Search className="w-4 h-4" />
              Apply Filters
            </button>
          </div>
        </form>

        {/* --- RESULTS GRID, SKELETONS & EMPTY STATE --- */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-stone-200/70" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-3/4 bg-stone-200/80 rounded-lg" />
                  <div className="h-4 w-1/2 bg-stone-200/60 rounded-lg" />
                  <div className="flex gap-2 pt-3 border-t border-stone-100">
                    <div className="h-5 w-14 bg-stone-200/60 rounded-md" />
                    <div className="h-5 w-14 bg-stone-200/60 rounded-md" />
                    <div className="h-5 w-20 bg-stone-200/60 rounded-md" />
                  </div>
                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                    <div className="h-6 w-24 bg-stone-200/80 rounded-lg" />
                    <div className="h-4 w-20 bg-stone-200/60 rounded-md" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : properties.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.map((p) => (
              <PropertyCard key={p._id} property={p} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-dashed border-stone-300 p-16 text-center max-w-2xl mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-4">
              <SearchX className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              No available homes match your current filters
            </h3>
            <p className="text-sm text-slate-500 mt-1.5">
              Try widening your price range, clearing the locality search, or
              resetting all filters.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset All Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Properties;
