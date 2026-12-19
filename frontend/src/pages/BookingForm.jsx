import { useState, useEffect, useRef } from "react";
import api from "../api/axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { CalendarDays, MapPin, Users, ClipboardList } from "lucide-react";
import { useMenuDraft } from "../context/useMenuDraft";

const MIN_ADVANCE_DAYS = 3;

// Reusable indicator for required fields
const requiredMark = (
  <span className="text-red-700" aria-hidden="true">
    *
  </span>
);

const MIN_ADVANCE_MESSAGE = `Bookings need at least ${MIN_ADVANCE_DAYS} calendar days' notice.`;

function getMinEventDate(now = Date.now()) {
  return new Date(now + (MIN_ADVANCE_DAYS * 24 + 5.5) * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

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
  const [showAllMenus, setShowAllMenus] = useState(false);

  // Booking form state
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    eventType: "",
    eventDate: "",
    eventStartTime: "",
    eventEndTime: "",
    foodServiceTime: "",
    venue: "",
    guests: "",
    notes: "",
  });

  // Track fields the customer has interacted with
  const [touched, setTouched] = useState({});

  // Customer account information
  const [accountEmail, setAccountEmail] = useState("");
  const [profileError, setProfileError] = useState("");

  // Event date availability
  const [availabilityResult, setAvailabilityResult] = useState(null);
  const [availabilityRetry, setAvailabilityRetry] = useState(0);

  // Earliest allowed event date — three calendar days in IST
  const [serverMinEventDate, setServerMinEventDate] = useState("");

  const localMinEventDate = getMinEventDate();

  const minEventDate =
    serverMinEventDate > localMinEventDate
      ? serverMinEventDate
      : localMinEventDate;

  const [loading, setLoading] = useState(false);
  const submitLock = useRef(false);

  // Fetch logged-in customer information
  useEffect(() => {
    const controller = new AbortController();

    const fetchProfile = async () => {
      try {
        const response = await api.get("/users/me", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setAccountEmail(response.data.email || "");

        setForm((prev) => ({
          ...prev,
          fullName: prev.fullName || response.data.name || "",
        }));
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Unable to load customer profile:", error);
          setProfileError(
            "Unable to load your account details. Please refresh the page.",
          );
        }
      }
    };

    fetchProfile();

    return () => controller.abort();
  }, []);

  // Check event date availability
  useEffect(() => {
    const date = form.eventDate;

    if (!date || date < minEventDate) return;

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const response = await api.get("/bookings/availability", {
          params: { date },
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (
          response.data.eventDay !== date ||
          typeof response.data.available !== "boolean"
        ) {
          throw new Error("Invalid availability response.");
        }

        const { available, reason, earliestEventDay } = response.data;

        if (!/^\d{4}-\d{2}-\d{2}$/.test(earliestEventDay || "")) {
          throw new Error("Invalid minimum event date.");
        }

        let status;

        if (available && reason === null) {
          status = "available";
        } else if (!available && reason === "insufficient_notice") {
          status = "insufficient_notice";
        } else if (!available && reason === "reserved") {
          status = "reserved";
        } else {
          throw new Error("Invalid availability reason.");
        }

        setServerMinEventDate(earliestEventDay);

        setAvailabilityResult({
          date,
          status,
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Availability check failed:", error);

          setAvailabilityResult({
            date,
            status: "error",
          });
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [form.eventDate, minEventDate, availabilityRetry]);

  // Current date availability status
  const dateStatus = !form.eventDate
    ? "idle"
    : form.eventDate < minEventDate
      ? "insufficient_notice"
      : availabilityResult?.date === form.eventDate
        ? availabilityResult.status
        : "checking";

  const refreshAvailability = () => {
    setAvailabilityResult(null);
    setAvailabilityRetry((prev) => prev + 1);
  };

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

  // Selected dishes and live price calculation
  const selectedMenus = menus.filter((menu) => menuIds.includes(menu._id));

  const unselectedMenus = menus.filter((menu) => !menuIds.includes(menu._id));

  const isMenuExpanded = showAllMenus || selectedMenus.length === 0;

  const visibleMenus = isMenuExpanded ? menus : selectedMenus;

  const pricePerGuest = selectedMenus.reduce(
    (total, menu) => total + menu.price,
    0,
  );

  const validGuestCount =
    Number.isInteger(form.guests) && form.guests >= 10 && form.guests <= 1000;

  // Inline field validation
  const phoneError =
    touched.phone && !/^[6-9]\d{9}$/.test(form.phone)
      ? "Please enter a valid mobile number."
      : "";
  const guestsError =
    touched.guests && !validGuestCount
      ? "Enter a whole number between 10 and 1,000."
      : "";

  // Event timing validation
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

  const validStartTime = timePattern.test(form.eventStartTime);
  const validEndTime = timePattern.test(form.eventEndTime);
  const validFoodServiceTime = timePattern.test(form.foodServiceTime);

  const startTimeError = !validStartTime
    ? "Please select an event start time."
    : "";

  const endTimeError = !validEndTime
    ? "Please select an event end time."
    : validStartTime && form.eventEndTime <= form.eventStartTime
      ? "End time must be after the start time."
      : "";

  const foodServiceError = !validFoodServiceTime
    ? "Please select a food service time."
    : validStartTime &&
        validEndTime &&
        !endTimeError &&
        (form.foodServiceTime < form.eventStartTime ||
          form.foodServiceTime >= form.eventEndTime)
      ? "Food service time must be during the event."
      : "";

  // Display errors only after field interaction
  const showStartTimeError = touched.eventStartTime && startTimeError;
  const showEndTimeError = touched.eventEndTime && endTimeError;
  const showFoodServiceError = touched.foodServiceTime && foodServiceError;

  const canEstimate =
    catalogReady && selectedMenus.length > 0 && unavailableIds.length === 0;

  const estimatedTotal =
    canEstimate && validGuestCount ? pricePerGuest * form.guests : null;

  const formatPrice = (amount) =>
    amount.toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    });

  // Booking submission readiness
  const getSubmitDisabledReason = () => {
    if (loading) {
      return "Submitting your booking request...";
    }

    if (!ready || !canSelect) {
      return "Your booking session is not ready.";
    }

    if (!catalogReady) {
      return "Please load the menu before continuing.";
    }

    if (unavailableIds.length > 0) {
      return "Remove unavailable dishes to continue.";
    }

    if (!form.fullName.trim()) {
      return "Please enter your full name.";
    }

    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      return "Please enter a valid mobile number.";
    }

    if (!form.eventType) {
      return "Please select an event type.";
    }

    if (!form.eventDate) {
      return "Please select an event date.";
    }

    if (dateStatus === "insufficient_notice") {
      return MIN_ADVANCE_MESSAGE;
    }

    if (dateStatus === "checking") {
      return "Checking event date availability...";
    }

    if (dateStatus === "reserved") {
      return "Choose another date. This date is already booked.";
    }

    if (dateStatus !== "available") {
      return "Please retry the date availability check.";
    }

    if (startTimeError) return startTimeError;
    if (endTimeError) return endTimeError;
    if (foodServiceError) return foodServiceError;

    if (!validGuestCount) {
      return "Enter a guest count between 10 and 1,000.";
    }

    if (!form.venue.trim()) {
      return "Please enter your event venue.";
    }

    if (menuIds.length === 0) {
      return "Select at least one dish to continue.";
    }

    return "";
  };

  const submitDisabledReason = getSubmitDisabledReason();
  // Mark a field as touched when the customer leaves it
  const handleBlur = (e) => {
    const { name } = e.target;

    setTouched((prev) => ({
      ...prev,
      [name]: true,
    }));
  };

  // Handle event details
  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "eventDate") {
      setAvailabilityResult(null);
    }

    setForm((prev) => ({
      ...prev,
      [name]: name === "guests" && value !== "" ? Number(value) : value,
    }));
  };

  // Submit booking
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitLock.current || loading) return;

    // Recheck the advance notice policy at submission time
    if (form.eventDate && form.eventDate < getMinEventDate()) {
      toast.error(MIN_ADVANCE_MESSAGE);
      refreshAvailability();
      return;
    }

    // Validate all booking requirements
    if (submitDisabledReason) {
      toast.error(submitDisabledReason);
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
      // Recheck availability when the date is no longer eligible
      const responseData = error.response?.data;

      if (responseData?.reason === "insufficient_notice") {
        if (/^\d{4}-\d{2}-\d{2}$/.test(responseData.earliestEventDay || "")) {
          setServerMinEventDate(responseData.earliestEventDay);
        }

        refreshAvailability();
      } else if (error.response?.status === 409) {
        refreshAvailability();
      }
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
    <div className="bg-canvas min-h-screen text-ink">
      {/* Page Header */}
      <section className="border-b border-outline">
        <div className="page-container py-8 sm:py-10">
          <p className="text-secondary text-xs uppercase tracking-widest font-semibold mb-3">
            Plan your celebration
          </p>

          <h1 className="page-heading mb-3">Book your event.</h1>

          <p className="body-text text-muted max-w-2xl">
            Tell us about your occasion and create your perfect catering
            experience.
          </p>
          <p className="text-sm text-muted mt-3">
            Fields marked with {requiredMark} are required.
          </p>
        </div>
      </section>

      {/* Booking Form */}
      <main className="page-container page-spacing">
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-start gap-6 lg:gap-8"
        >
          {/* Left Column */}
          <div className="min-w-0 space-y-6">
            {/* Contact Information */}
            <section className="surface-card card-padding">
              <h2 className="font-heading text-xl sm:text-2xl font-semibold mb-2">
                Contact information
              </h2>

              <p className="muted-text mb-5">
                Tell us who we should contact about your booking.
              </p>

              <div className="space-y-5">
                {/* Full Name */}
                <div>
                  <label htmlFor="fullName" className="form-label">
                   Full name {requiredMark}
                  </label>

                  <input
                    id="fullName"
                    type="text"
                    name="fullName"
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    required
                    className="form-input"
                  />
                </div>

                {/* Account Email */}
                <div>
                  <label htmlFor="email" className="form-label">
                    Email address
                  </label>

                  <input
                    id="email"
                    type="email"
                    value={accountEmail}
                    placeholder={
                      profileError ? "Email unavailable" : "Loading email..."
                    }
                    readOnly
                    className="form-input bg-canvas cursor-not-allowed"
                    aria-describedby="email-helper"
                  />

                  <p id="email-helper" className="form-helper">
                    {profileError || "This is your registered account email."}
                  </p>
                </div>

                {/* Mobile Number */}
                <div>
                  <label htmlFor="phone" className="form-label">
                    Mobile number {requiredMark}
                  </label>

                  <div className="flex items-stretch gap-2">
                    <span className="flex items-center px-3 border border-outline rounded-lg bg-canvas text-sm">
                      +91
                    </span>

                    <input
                      id="phone"
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(phoneError)}
                      placeholder="Enter mobile number"
                      autoComplete="tel-national"
                      inputMode="numeric"
                      maxLength={10}
                      pattern="[6-9][0-9]{9}"
                      required
                      aria-describedby="phone-helper"
                      className="form-input min-w-0 flex-1"
                    />
                  </div>

                  <p
                    id="phone-helper"
                    className={
                      phoneError ? "text-sm text-red-700 mt-1" : "form-helper"
                    }
                    aria-live="polite"
                  >
                    {phoneError ||
                      "Enter a valid 10-digit Indian mobile number."}
                  </p>
                </div>
              </div>
            </section>
            {/* Event Details */}
            <section className="surface-card card-padding">
              <div className="flex items-center gap-3 mb-2">
                <CalendarDays
                  className="w-6 h-6 text-secondary"
                  aria-hidden="true"
                />

                <h2 className="font-heading text-xl sm:text-2xl font-semibold">
                  Event details
                </h2>
              </div>

              <p className="muted-text mb-6">
                Share the details of your upcoming occasion.
              </p>

              <div className="space-y-5">
                {/* Event Type and Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="eventType" className="form-label">
                      Event type {requiredMark}
                    </label>

                    <select
                      id="eventType"
                      name="eventType"
                      value={form.eventType}
                      onChange={handleChange}
                      required
                      className="form-input"
                    >
                      <option value="">Select event type</option>
                      <option value="Wedding">Wedding</option>
                      <option value="Birthday">Birthday</option>
                      <option value="Corporate">Corporate</option>
                      <option value="Outdoor">Outdoor</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="eventDate" className="form-label">
                      Event date {requiredMark}
                    </label>

                    <input
                      id="eventDate"
                      type="date"
                      name="eventDate"
                      value={form.eventDate}
                      onChange={handleChange}
                      min={minEventDate}
                      required
                      className="form-input"
                      aria-describedby="date-availability"
                      aria-invalid={
                        dateStatus === "reserved" ||
                        dateStatus === "insufficient_notice"
                      }
                    />

                    <div
                      id="date-availability"
                      className="mt-1"
                      aria-live="polite"
                    >
                      {dateStatus === "idle" && (
                        <p className="form-helper">
                          Book at least {MIN_ADVANCE_DAYS} calendar days in
                          advance (IST).
                        </p>
                      )}

                      {dateStatus === "insufficient_notice" && (
                        <p className="text-sm text-red-700">
                          {MIN_ADVANCE_MESSAGE}
                        </p>
                      )}

                      {dateStatus === "checking" && (
                        <p className="text-sm text-muted">
                          Checking date availability...
                        </p>
                      )}

                      {dateStatus === "available" && (
                        <p className="text-sm font-medium text-secondary">
                          Available for booking requests.
                        </p>
                      )}

                      {dateStatus === "reserved" && (
                        <p className="text-sm font-medium text-red-700">
                          This date is already booked. Please choose another
                          date.
                        </p>
                      )}

                      {dateStatus === "error" && (
                        <div className="space-y-2">
                          <p className="text-sm text-red-700">
                            Unable to check date availability.
                          </p>

                          <button
                            type="button"
                            onClick={refreshAvailability}
                            className="text-sm text-primary underline font-medium"
                          >
                            Try again
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Event Timings */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-ink">
                      Event timings
                    </h3>

                    <span className="text-xs text-muted">
                      Indian Standard Time (IST)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {/* Event Start Time */}
                    <div>
                      <label htmlFor="eventStartTime" className="form-label">
                        Event start time {requiredMark}
                      </label>

                      <input
                        id="eventStartTime"
                        type="time"
                        name="eventStartTime"
                        value={form.eventStartTime}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        required
                        aria-invalid={Boolean(showStartTimeError)}
                        aria-describedby="start-time-helper"
                        className="form-input"
                      />

                      <p
                        id="start-time-helper"
                        className={
                          showStartTimeError
                            ? "text-sm text-red-700 mt-1"
                            : "form-helper"
                        }
                        aria-live="polite"
                      >
                        {showStartTimeError || "When will your event begin?"}
                      </p>
                    </div>

                    {/* Event End Time */}
                    <div>
                      <label htmlFor="eventEndTime" className="form-label">
                        Event end time {requiredMark}
                      </label>

                      <input
                        id="eventEndTime"
                        type="time"
                        name="eventEndTime"
                        value={form.eventEndTime}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        required
                        aria-invalid={Boolean(showEndTimeError)}
                        aria-describedby="end-time-helper"
                        className="form-input"
                      />

                      <p
                        id="end-time-helper"
                        className={
                          showEndTimeError
                            ? "text-sm text-red-700 mt-1"
                            : "form-helper"
                        }
                        aria-live="polite"
                      >
                        {showEndTimeError || "When will your event finish?"}
                      </p>
                    </div>
                  </div>

                  {/* Food Service Time */}
                  <div>
                    <label htmlFor="foodServiceTime" className="form-label">
                      Food service time {requiredMark}
                    </label>

                    <input
                      id="foodServiceTime"
                      type="time"
                      name="foodServiceTime"
                      value={form.foodServiceTime}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      required
                      aria-invalid={Boolean(showFoodServiceError)}
                      aria-describedby="food-service-helper"
                      className="form-input"
                    />

                    <p
                      id="food-service-helper"
                      className={
                        showFoodServiceError
                          ? "text-sm text-red-700 mt-1"
                          : "form-helper"
                      }
                      aria-live="polite"
                    >
                      {showFoodServiceError ||
                        "When should the food be ready to serve your guests?"}
                    </p>
                  </div>
                  <p className="form-helper">
                    Events must start and end on the same day. Food service must
                    be during the event.
                  </p>
                </div>

                {/* Guest Count */}
                <div>
                  <label
                    htmlFor="guests"
                    className="form-label flex items-center gap-2"
                  >
                    <Users
                      className="w-4 h-4 text-secondary"
                      aria-hidden="true"
                    />
                    Number of guests {requiredMark}
                  </label>

                  <input
                    id="guests"
                    type="number"
                    name="guests"
                    value={form.guests}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(guestsError)}
                    placeholder="e.g. 100"
                    required
                    min="10"
                    max="1000"
                    step="1"
                    aria-describedby="guests-helper"
                    className="form-input"
                  />

                  <p
                    id="guests-helper"
                    className={
                      guestsError ? "text-sm text-red-700 mt-1" : "form-helper"
                    }
                    aria-live="polite"
                  >
                    {guestsError ||
                      "We cater for events with 10 to 1,000 guests."}
                  </p>
                </div>

                {/* Venue */}
                <div>
                  <label
                    htmlFor="venue"
                    className="form-label flex items-center gap-2"
                  >
                    <MapPin
                      className="w-4 h-4 text-secondary"
                      aria-hidden="true"
                    />
                    Venue / Address {requiredMark}
                  </label>

                  <input
                    id="venue"
                    type="text"
                    name="venue"
                    value={form.venue}
                    onChange={handleChange}
                    placeholder="Enter your event venue or address"
                    required
                    className="form-input"
                  />
                </div>

                {/* Additional Notes */}
                <div>
                  <label htmlFor="notes" className="form-label">
                    Additional notes
                  </label>

                  <textarea
                    id="notes"
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    rows="4"
                    placeholder="Mention any special requests for your event..."
                    className="form-input resize-y"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Right Column */}
          <div className="min-w-0 surface-card card-padding space-y-6">
            {/* Select Menus */}
            <fieldset disabled={loading || !ready || !canSelect}>
              <legend className="font-heading text-xl sm:text-2xl font-semibold mb-3 flex items-center gap-2">
                <ClipboardList
                  className="w-5 h-5 text-secondary"
                  aria-hidden="true"
                />
                Your menu {requiredMark}
              </legend>
              {(!ready || !canSelect) && (
                <p role="status" className="form-helper">
                  Your booking session is not ready.
                </p>
              )}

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
              {catalogReady && menus.length > 0 && (
                <div
                  id="booking-menu-list"
                  role="region"
                  aria-label={
                    isMenuExpanded
                      ? "Available menu items"
                      : "Selected menu items"
                  }
                  tabIndex={0}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3 lg:max-h-96 lg:overflow-y-auto lg:pr-2 lg:overscroll-contain"
                >
                  {visibleMenus.map((menu) => {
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
                          onChange={() => {
                            if (selectedMenus.length === 0) {
                              setShowAllMenus(true);
                            }

                            toggleDish(menu._id);
                          }}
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
              {/* Empty Selection Guidance */}
              {catalogReady &&
                menus.length > 0 &&
                selectedMenus.length === 0 && (
                  <p className="form-helper mt-3">
                    Select dishes to create your catering menu.
                  </p>
                )}

              {/* Expand Additional Dishes */}
              {catalogReady &&
                selectedMenus.length > 0 &&
                unselectedMenus.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAllMenus((prev) => !prev)}
                    aria-expanded={isMenuExpanded}
                    aria-controls="booking-menu-list"
                    className="btn btn-outline w-full mt-4"
                  >
                    {isMenuExpanded
                      ? "Show selected dishes only"
                      : `+ Add more dishes (${unselectedMenus.length})`}
                  </button>
                )}
            </fieldset>

            {/* Booking Summary */}
            <section
              className="border-t border-outline pt-6 space-y-4"
              aria-labelledby="booking-summary-heading"
            >
              <h2
                id="booking-summary-heading"
                className="font-heading text-xl sm:text-2xl font-semibold"
              >
                Booking summary
              </h2>

              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Selected dishes</dt>
                  <dd className="font-medium">{menuIds.length}</dd>
                </div>

                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Price per guest</dt>
                  <dd className="font-medium">
                    {canEstimate ? formatPrice(pricePerGuest) : "—"}
                  </dd>
                </div>

                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Number of guests</dt>
                  <dd className="font-medium">
                    {validGuestCount ? form.guests : "—"}
                  </dd>
                </div>

                <div className="flex justify-between items-center gap-3 border-t border-outline pt-4">
                  <dt className="font-semibold">Estimated total</dt>

                  <dd
                    className="font-sans text-xl font-semibold tabular-nums text-ink"
                    aria-live="polite"
                  >
                    {estimatedTotal !== null
                      ? formatPrice(estimatedTotal)
                      : "—"}
                  </dd>
                </div>
              </dl>

              <p className="form-helper">
                The final booking price is calculated by the server when you
                submit your request.
              </p>

              {/* Confirmation Information */}
              <div className="bg-canvas border border-outline rounded-lg p-4">
                <h3 className="text-sm font-semibold text-ink mb-2">
                  What happens next?
                </h3>

                <p className="text-sm text-muted leading-relaxed">
                  Your request will be reviewed by our catering team. Submitting
                  a request does not reserve the event date. You can track your
                  booking status in My Bookings.
                </p>
              </div>
            </section>

            {/* Booking and Cancellation Policy */}
            <section
              className="bg-secondary-light border border-outline rounded-lg p-4 space-y-2"
              aria-labelledby="booking-policy-heading"
            >
              <h3
                id="booking-policy-heading"
                className="text-sm font-semibold text-ink"
              >
                Booking &amp; cancellation policy
              </h3>

              <ul className="list-disc pl-4 space-y-1 text-sm text-muted leading-relaxed">
                <li>
                  Book at least {MIN_ADVANCE_DAYS} calendar days in advance
                  (IST).
                </li>

                <li>
                  Pending requests can be cancelled before the event starts.
                </li>

                <li>
                  Confirmed bookings can be cancelled online at least 48 hours
                  before the event starts.
                </li>

                <li>For late cancellations, contact the caterer.</li>
              </ul>
            </section>

            {/* Submit Button */}
            <div>
              <button
                type="submit"
                disabled={Boolean(submitDisabledReason)}
                className="btn btn-primary w-full"
              >
                {loading ? "Submitting..." : "Submit Booking Request"}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
};

export default BookingForm;
