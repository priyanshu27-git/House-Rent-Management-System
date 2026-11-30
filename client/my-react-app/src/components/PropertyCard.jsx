import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import API from "../api";
import { MapPin, Heart, BedDouble, Bath, Building2 } from "lucide-react";
import { formatINR } from "../utils/formatters";

const formatFurnishingLabel = (value) => {
  if (value === "semi-furnished") return "Semi-Furnished";
  if (value === "furnished") return "Furnished";
  return "Unfurnished";
};

const formatTenantBadge = (value) => {
  if (value === "family") {
    return {
      label: "Family",
      className: "bg-emerald-50 text-emerald-700 border border-emerald-200/70",
    };
  }
  if (value === "bachelor") {
    return {
      label: "Bachelor",
      className: "bg-slate-100 text-slate-700 border border-stone-200/80",
    };
  }
  return {
    label: "All Tenants",
    className: "bg-emerald-50/70 text-emerald-800 border border-emerald-200/60",
  };
};

const PropertyCard = ({ property }) => {
  const [isFavorite, setIsFavorite] = useState(Boolean(property.isFavorite));
  const [updating, setUpdating] = useState(false);
  const [imgError, setImgError] = useState(false);

  // Load the user's saved favorites when the card appears
  useEffect(() => {
    let isMounted = true;

    const checkFavorite = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setIsFavorite(false);
        return;
      }

      try {
        const { data } = await API.get("/api/favorites", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const exists = data.some(
          (item) => String(item._id || item) === String(property._id)
        );

        if (isMounted) setIsFavorite(exists);
      } catch (error) {
        console.error("Failed to load favorites:", error);
      }
    };

    checkFavorite();

    return () => {
      isMounted = false;
    };
  }, [property._id]);

  const handleFavoriteToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    const token = localStorage.getItem("token");

    if (!token) {
      alert("Please login to save favorites!");
      return;
    }

    if (updating) return;

    try {
      setUpdating(true);

      const { data } = await API.post(
        `/api/favorites/toggle/${property._id}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const updated = data.favorites?.some(
        (item) => String(item._id || item) === String(property._id)
      );

      setIsFavorite(
        typeof data.isFavorite === "boolean"
          ? data.isFavorite
          : typeof updated === "boolean"
          ? updated
          : !isFavorite
      );
    } catch (error) {
      console.error("Error updating favorites:", error);
    } finally {
      setUpdating(false);
    }
  };

  const tenantBadge = formatTenantBadge(property.tenantPreference);
  const imageSrc = property.images?.[0];

  return (
    <div className="group bg-white rounded-2xl border border-stone-200/90 overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-200/80 transition-all duration-200 flex flex-col relative">
      <Link to={`/properties/${property._id}`} className="flex-1 flex flex-col">
        {/* Image Header */}
        <div className="aspect-[4/3] relative overflow-hidden bg-stone-100">
          {imageSrc && !imgError ? (
            <img
              src={imageSrc}
              alt={property.title}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 gap-2">
              <Building2 className="w-10 h-10 text-stone-300" />
              <span className="text-xs font-medium text-stone-400">
                No image available
              </span>
            </div>
          )}

          <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-slate-800 text-xs font-semibold px-2.5 py-1 rounded-full shadow-xs">
            {property.propertyType || "Apartment"}
          </div>
        </div>

        {/* Card Body */}
        <div className="p-5 flex-1 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-lg line-clamp-1 group-hover:text-emerald-700 transition-colors">
              {property.title}
            </h3>

            <div className="flex items-center gap-1.5 mt-1 text-sm text-slate-500">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="line-clamp-1">{property.location}</span>
            </div>

            {/* Tier-2 Spec Pills Row */}
            <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-3 border-t border-stone-100 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 bg-stone-100/80 text-slate-700 px-2 py-0.5 rounded-md font-medium">
                <BedDouble className="w-3.5 h-3.5 text-emerald-600" />
                {property.bedrooms ?? 1} Bed
              </span>
              <span className="inline-flex items-center gap-1 bg-stone-100/80 text-slate-700 px-2 py-0.5 rounded-md font-medium">
                <Bath className="w-3.5 h-3.5 text-emerald-600" />
                {property.bathrooms ?? 1} Bath
              </span>
              <span className="bg-stone-100 text-slate-700 px-2 py-0.5 rounded-md font-medium">
                {formatFurnishingLabel(property.furnishing)}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md font-medium ${tenantBadge.className}`}
              >
                {tenantBadge.label}
              </span>
            </div>
          </div>

          {/* Card Footer */}
          <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-extrabold text-slate-900 tabular-nums">
                {formatINR(property.price)}
              </span>
              <span className="text-xs font-normal text-slate-500">/mo</span>
            </div>

            <span className="text-xs font-semibold text-emerald-700 group-hover:translate-x-0.5 transition-transform">
              View Details &rarr;
            </span>
          </div>
        </div>
      </Link>

      {/* Favorite Heart button outside Link */}
      <button
        type="button"
        onClick={handleFavoriteToggle}
        disabled={updating}
        aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
        className={`absolute top-3 right-3 z-10 p-2 rounded-full bg-white/95 hover:bg-white shadow-xs transition-all cursor-pointer disabled:opacity-60 ${
          isFavorite ? "text-rose-500" : "text-slate-500 hover:text-rose-500"
        }`}
      >
        <Heart className={`w-4 h-4 ${isFavorite ? "fill-current" : ""}`} />
      </button>
    </div>
  );
};

export default PropertyCard;
