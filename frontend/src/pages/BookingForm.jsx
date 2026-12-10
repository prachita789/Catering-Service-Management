import React, { useState, useEffect, useRef } from "react";
import api from "../api/axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { CalendarDays, MapPin, Users, ClipboardList } from "lucide-react";
import { useMenuDraft } from "../context/MenuDraftContext";

const BookingForm = () => {
  const navigate = useNavigate();

  // Shared menu selection
  const { menuIds, ready, canSelect, toggleDish, replaceMenuIds, clearDraft } =
    useMenuDraft();

  // Menu catalogue state
  const [menus, setMenus] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState("");
  const [retry, setRetry] = useState(0);

  // Booking form state
  const [form, setForm] = useState({
    fullName: "",
    eventType: "",
    eventDate: "",
    venue: "",
    guests: "",
    notes: "",
  });

  const [loading, setLoading] = useState(false);
  const submitLock = useRef(false);

  // Fetch currently available dishes
  useEffect(() => {
    const controller = new AbortController();

    const fetchMenus = async () => {
      try {
        setMenuLoading(true);
        setMenuError("");

        const response = await api.get("/menus", {
          params: {
            available: true,
          },
          signal: controller.signal,
        });

        if (!Array.isArray(response.data)) {
          throw new Error("Invalid menu response.");
        }

        if (!controller.signal.aborted) {
          setMenus(response.data);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Error fetching menus:", error);
          setMenuError("Unable to load the menu. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setMenuLoading(false);
        }
      }
    };

    fetchMenus();

    return () => controller.abort();
  }, [retry]);

  // Validate selections against the current catalogue
  const catalogReady = !menuLoading && !menuError;

  const availableIds = new Set(menus.map((menu) => menu._id));

  const unavailableIds = catalogReady
    ? menuIds.filter((id) => !availableIds.has(id))
    : [];

  const removeUnavailableDishes = () => {
    replaceMenuIds(menuIds.filter((id) => availableIds.has(id)));
  };

  // Handle event details
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: name === "guests" && value !== "" ? Number(value) : value,
    }));
  };

  // Submit booking
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitLock.current || loading) return;

    if (!ready || !canSelect) {
      toast.error("Your booking session is not ready.");
      return;
    }

    if (!catalogReady) {
      toast.error("Please load the menu before continuing.");
      return;
    }

    if (unavailableIds.length > 0) {
      toast.error("Please remove unavailable dishes.");
      return;
    }

    if (menuIds.length === 0) {
      toast.error("Please select at least one menu item.");
      return;
    }

    if (
      !Number.isInteger(form.guests) ||
      form.guests < 10 ||
      form.guests > 1000
    ) {
      toast.error("Enter a guest count between 10 and 1000.");
      return;
    }

    submitLock.current = true;
    setLoading(true);

    try {
      await api.post("/bookings", {
        ...form,
        menuIds,
      });

      // Clear the draft only after successful submission
      clearDraft();

      toast.success(
        "Booking request submitted successfully. Awaiting admin confirmation.",
      );

      navigate("/my-bookings", { replace: true });
    } catch (error) {
      console.error("Booking submission failed:", error);

      toast.error(
        error.response?.data?.message ||
          "Something went wrong. Please try again.",
      );
    } finally {
      submitLock.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#fffaf5] min-h-screen text-gray-800">
      {/* Hero Section */}
      <section
        className="relative bg-cover bg-center h-[50vh] flex items-center justify-center"
        style={{
          backgroundImage:
            "linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url('https://images.unsplash.com/photo-1546039907-7fa05f864c02?auto=format&fit=crop&w=1600&q=80')",
        }}
      >
        <div className="text-center text-white max-w-2xl px-4">
          <h1 className="text-4xl font-bold mb-3">Plan Your Perfect Event</h1>
          <p className="text-lg text-gray-200">
            Fill in your details below and we’ll craft a memorable experience
            for you.
          </p>
        </div>
      </section>

      {/* Booking Form */}
      <main className="max-w-3xl mx-auto my-16 bg-white/80 backdrop-blur-lg p-10 rounded-3xl shadow-lg border border-amber-100">
        <h2 className="text-3xl font-bold text-center text-amber-700 mb-8">
          Event Booking Form
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Full Name */}
          <div>
            <label className="block font-medium mb-2">Full Name</label>
            <input
              type="text"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="John Doe"
              required
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          {/* Event Type */}
          <div>
            <label className="block font-medium mb-2">Event Type</label>
            <select
              name="eventType"
              value={form.eventType}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none"
            >
              <option value="">-- Select Event Type --</option>
              <option value="Wedding">Wedding</option>
              <option value="Birthday">Birthday</option>
              <option value="Corporate">Corporate</option>
              <option value="Outdoor">Outdoor</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Event Date */}
          <div>
            <label className="block font-medium mb-2 items-center gap-2">
              <CalendarDays className="w-5 h-5 text-amber-600" />
              Event Date
            </label>
            <input
              type="date"
              name="eventDate"
              value={form.eventDate}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          {/* Venue */}
          <div>
            <label className="font-medium mb-2 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-amber-600" />
              Venue / Address
            </label>
            <input
              type="text"
              name="venue"
              value={form.venue}
              onChange={handleChange}
              placeholder="The Royal Banquet Hall"
              required
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          {/* Guests */}
          <div>
            <label className="font-medium mb-2 flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-600" />
              Number of Guests
            </label>
            <input
              type="number"
              name="guests"
              value={form.guests}
              onChange={handleChange}
              placeholder="e.g. 100"
              required
              min="10"
              max="1000"
              step="1"
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          {/* Select Menus */}
          <fieldset disabled={loading || !ready || !canSelect}>
            <legend className="form-label flex items-center gap-2 mb-3">
              <ClipboardList
                className="w-5 h-5 text-secondary"
                aria-hidden="true"
              />
              Select Menu Items
            </legend>

            {/* Loading State */}
            {menuLoading && (
              <p className="muted-text py-4" role="status">
                Loading available dishes...
              </p>
            )}

            {/* Error State */}
            {!menuLoading && menuError && (
              <div className="surface-card card-padding">
                <p className="body-text mb-3" role="alert">
                  {menuError}
                </p>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setRetry((prev) => prev + 1)}
                >
                  Try Again
                </button>
              </div>
            )}

            {/* Unavailable Selection Warning */}
            {catalogReady && unavailableIds.length > 0 && (
              <div className="highlight-card card-padding mb-4">
                <p className="body-text mb-3" role="alert">
                  Some of your selected dishes are no longer available. Please
                  remove them before submitting your booking.
                </p>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={removeUnavailableDishes}
                >
                  Remove unavailable dishes
                </button>
              </div>
            )}

            {/* Empty State */}
            {catalogReady && menus.length === 0 && (
              <p className="muted-text py-4">
                No dishes are currently available.
              </p>
            )}

            {/* Selected Count */}
            {catalogReady && menus.length > 0 && (
              <p
                className="text-secondary text-sm font-medium mb-4"
                role="status"
              >
                {menuIds.length} {menuIds.length === 1 ? "dish" : "dishes"}{" "}
                selected
              </p>
            )}

            {/* Available Menu Items */}
            {catalogReady && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {menus.map((menu) => {
                  const selected = menuIds.includes(menu._id);

                  return (
                    <label
                      key={menu._id}
                      className={`flex items-center gap-3 border px-4 py-3 rounded-lg cursor-pointer transition-colors motion-reduce:transition-none ${
                        selected
                          ? "bg-secondary-light border-secondary"
                          : "bg-surface border-outline hover:border-secondary"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleDish(menu._id)}
                        className="w-4 h-4 shrink-0 accent-secondary"
                      />

                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-ink">
                          {menu.title}
                        </span>

                        <span className="block text-sm text-primary">
                          ₹{menu.price.toLocaleString("en-IN")} / guest
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>

          {/* Notes */}
          <div>
            <label className="block font-medium mb-2">Additional Notes</label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows="3"
              placeholder="Mention any special requests or dietary needs"
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none"
            ></textarea>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={
              loading ||
              !ready ||
              !canSelect ||
              !catalogReady ||
              unavailableIds.length > 0 ||
              menuIds.length === 0
            }
            className="btn btn-primary w-full"
          >
            {loading ? "Submitting..." : "Submit Booking Request"}
          </button>
        </form>
      </main>
    </div>
  );
};

export default BookingForm;
