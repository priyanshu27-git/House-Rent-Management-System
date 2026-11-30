
import React, { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import API from "../api";
import { createClient } from "@supabase/supabase-js";
import { Upload, X, Plus, Loader2, MapPin, IndianRupee, Home, FileText, BedDouble, Bath, Sofa, Users, ArrowLeft } from "lucide-react";

const supabaseUrl = "https://dptpdxyktnsoytwcwmqw.supabase.co";
const supabaseKey = "sb_publishable_vaBENpuovd-5mst2K_6uNA_ldw2OzlH";
const supabase = createClient(supabaseUrl, supabaseKey);

const AddProperty = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditMode);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    location: "",
    propertyType: "Apartment",
    bedrooms: 1,
    bathrooms: 1,
    furnishing: "unfurnished",
    tenantPreference: "any",
  });

  const [existingImages, setExistingImages] = useState([]);
  const [images, setImages] = useState([]);
  const [previews, setPreviews] = useState([]);

  // Fetch existing property when editing
  useEffect(() => {
    if (!isEditMode) return;

    const fetchProperty = async () => {
      try {
        const token = localStorage.getItem("token");
        const config = token
          ? { headers: { Authorization: `Bearer ${token}` } }
          : {};
        const res = await API.get(`/api/properties/${id}`, config);

        const property = res.data;

        setFormData({
          title: property.title || "",
          description: property.description || "",
          price: property.price || "",
          location: property.location || "",
          propertyType: property.propertyType || "Apartment",
          bedrooms: property.bedrooms ?? 1,
          bathrooms: property.bathrooms ?? 1,
          furnishing: property.furnishing || "unfurnished",
          tenantPreference: property.tenantPreference || "any",
        });

        setExistingImages(property.images || []);
      } catch (error) {
        console.error("Failed to fetch property:", error);
        alert("Unable to load property details.");
        navigate("/my-listings");
      } finally {
        setFetching(false);
      }
    };

    fetchProperty();
  }, [id, isEditMode, navigate]);

  // Select new images
  const handleImageChange = (e) => {
    if (!e.target.files) return;

    const newFiles = Array.from(e.target.files);
    const availableSlots = 5 - existingImages.length - images.length;

    if (availableSlots <= 0) {
      alert("Maximum 5 images allowed.");
      e.target.value = "";
      return;
    }

    const selectedFiles = newFiles.slice(0, availableSlots);

    if (newFiles.length > availableSlots) {
      alert(`Only ${availableSlots} more image(s) can be added.`);
    }

    setImages((prev) => [...prev, ...selectedFiles]);

    const newPreviews = selectedFiles.map((file) =>
      URL.createObjectURL(file)
    );

    setPreviews((prev) => [...prev, ...newPreviews]);

    e.target.value = "";
  };

  // Remove an existing image from the update payload
  const removeExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Remove newly selected image
  const removeNewImage = (index) => {
    URL.revokeObjectURL(previews[index]);

    setImages((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // Upload new images to Supabase
  const uploadImages = async () => {
    const uploadedUrls = [];

    for (const file of images) {
      const fileName = `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}-${file.name}`;

      const filePath = `property_images/${fileName}`;

      const { error } = await supabase.storage
        .from("properties")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (error) {
        throw new Error(`Image upload failed: ${error.message}`);
      }

      const { data } = supabase.storage
        .from("properties")
        .getPublicUrl(filePath);

      uploadedUrls.push(data.publicUrl);
    }

    return uploadedUrls;
  };

  // Submit form
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (existingImages.length + images.length === 0) {
      alert("Please upload at least one image.");
      return;
    }

    setLoading(true);

    try {
      const uploadedUrls = await uploadImages();

      const finalData = {
        ...formData,
        bedrooms: Number(formData.bedrooms),
        bathrooms: Number(formData.bathrooms),
        furnishing: formData.furnishing,
        tenantPreference: formData.tenantPreference,
        images: [...existingImages, ...uploadedUrls],
      };

      const config = {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "application/json",
        },
      };

      if (isEditMode) {
        await API.put(`/api/properties/${id}`, finalData, config);
        alert("Property updated! It is awaiting admin approval.");
      } else {
        await API.post("/api/properties", finalData, config);
        alert("Property listed! Awaiting admin approval.");
      }

      navigate("/my-listings");
    } catch (error) {
      console.error("Property submission error:", error);
      alert(error.response?.data?.message || error.message || "Failed to save property.");
    } finally {
      setLoading(false);
    }
  };

  // Loading existing property
  if (fetching) {
    return (
      <div className="bg-[#FAFAF9] min-h-screen py-12 px-4">
        <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
          <div className="h-8 w-56 bg-stone-200/80 rounded-lg" />
          <div className="bg-white rounded-2xl border border-stone-200/90 p-6 h-72" />
          <div className="bg-white rounded-2xl border border-stone-200/90 p-6 h-48" />
          <div className="bg-white rounded-2xl border border-stone-200/90 p-6 h-48" />
        </div>
      </div>
    );
  }

  const inputClass =
    "w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white outline-none transition-all";

  return (
    <div className="bg-[#FAFAF9] min-h-screen pb-20">
      {/* Page Header */}
      <div className="bg-white border-b border-stone-200/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              to="/my-listings"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-700 transition-colors mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to My Listings
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {isEditMode ? "Edit Your Property" : "List Your Property"}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {isEditMode
                ? "Update your property details and photos. Owner edits are re-verified before going live."
                : "Provide accurate specs and photos to attract qualified family or bachelor tenants."}
            </p>
          </div>
        </div>
      </div>

      {/* Form Sections */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Basic Property Details */}
          <section className="bg-white rounded-2xl border border-stone-200/90 p-6 shadow-xs space-y-5">
            <div className="border-b border-stone-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                1. Basic Property Details
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Core listing information shown in search and property detail pages.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-emerald-600" />
                  Title
                </label>
                <input
                  type="text"
                  required
                  className={inputClass}
                  placeholder="Modern 2-Bedroom Apartment"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <Home className="w-3.5 h-3.5 text-emerald-600" />
                  Property Type
                </label>
                <select
                  className={inputClass}
                  value={formData.propertyType}
                  onChange={(e) =>
                    setFormData({ ...formData, propertyType: e.target.value })
                  }
                >
                  <option value="Apartment">Apartment</option>
                  <option value="House">House</option>
                  <option value="Villa">Villa</option>
                  <option value="Studio">Studio</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                  Monthly Rent (₹ INR)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400 pointer-events-none">₹</span>
                  <input
                    type="number"
                    required
                    min="1"
                    className={`${inputClass} pl-7`}
                    placeholder="e.g. 12000"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({ ...formData, price: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  Location
                </label>
                <input
                  type="text"
                  required
                  className={inputClass}
                  placeholder="Downtown, New York"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 block">
                Description
              </label>
              <textarea
                required
                rows={4}
                className={`${inputClass} resize-none`}
                placeholder="Describe the features, amenities, and neighborhood..."
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />
            </div>
          </section>

          {/* Section 2: Room & Tenant Specifications */}
          <section className="bg-white rounded-2xl border border-stone-200/90 p-6 shadow-xs space-y-5">
            <div className="border-b border-stone-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                2. Room &amp; Tenant Specifications
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Help matching tenants filter for your property&apos;s layout and preferences.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <BedDouble className="w-3.5 h-3.5 text-emerald-600" />
                  Bedrooms
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  max="20"
                  className={inputClass}
                  value={formData.bedrooms}
                  onChange={(e) =>
                    setFormData({ ...formData, bedrooms: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <Bath className="w-3.5 h-3.5 text-emerald-600" />
                  Bathrooms
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  max="20"
                  className={inputClass}
                  value={formData.bathrooms}
                  onChange={(e) =>
                    setFormData({ ...formData, bathrooms: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <Sofa className="w-3.5 h-3.5 text-emerald-600" />
                  Furnishing
                </label>
                <select
                  className={inputClass}
                  value={formData.furnishing}
                  onChange={(e) =>
                    setFormData({ ...formData, furnishing: e.target.value })
                  }
                >
                  <option value="unfurnished">Unfurnished</option>
                  <option value="semi-furnished">Semi-Furnished</option>
                  <option value="furnished">Furnished</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-600" />
                  Preferred Tenant
                </label>
                <select
                  className={inputClass}
                  value={formData.tenantPreference}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      tenantPreference: e.target.value,
                    })
                  }
                >
                  <option value="any">Any (Family or Bachelor)</option>
                  <option value="family">Family Only</option>
                  <option value="bachelor">Bachelor Only</option>
                </select>
              </div>
            </div>
          </section>

          {/* Section 3: Property Photos (Max 5) */}
          <section className="bg-white rounded-2xl border border-stone-200/90 p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  3. Property Photos (Max 5)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload clear photos of rooms, kitchen, and building exterior.
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-600 tabular-nums bg-stone-100 px-2.5 py-1 rounded-full">
                {existingImages.length + images.length} / 5
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {existingImages.map((src, i) => (
                <div
                  key={`existing-${i}`}
                  className="relative aspect-square rounded-2xl overflow-hidden border border-stone-200 bg-stone-100 group"
                >
                  <img
                    src={src}
                    alt="Existing property"
                    className="w-full h-full object-cover"
                  />

                  <button
                    type="button"
                    onClick={() => removeExistingImage(i)}
                    className="absolute top-2 right-2 p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-xs opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                    aria-label="Remove existing photo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {previews.map((src, i) => (
                <div
                  key={`new-${i}`}
                  className="relative aspect-square rounded-2xl overflow-hidden border border-emerald-200 bg-stone-100 group"
                >
                  <img
                    src={src}
                    alt="New preview"
                    className="w-full h-full object-cover"
                  />

                  <button
                    type="button"
                    onClick={() => removeNewImage(i)}
                    className="absolute top-2 right-2 p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-xs opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                    aria-label="Remove new photo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {existingImages.length + images.length < 5 && (
                <label className="aspect-square rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/70 flex flex-col items-center justify-center cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/50 transition-all group">
                  <Plus className="w-7 h-7 text-stone-400 group-hover:text-emerald-600 transition-colors" />
                  <span className="text-xs font-semibold text-slate-600 group-hover:text-emerald-700 mt-1.5">
                    Add Photo
                  </span>

                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                </label>
              )}
            </div>
          </section>

          {/* Actions Row */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-2">
            <Link
              to="/my-listings"
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 text-slate-700 text-sm font-semibold text-center transition-all"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-8 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  {isEditMode ? "Save Changes" : "List Property Now"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddProperty;
