import { useEffect, useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import toast from "react-hot-toast";
import {
  CalendarDays,
  MapPin,
  Users,
  Eye,
  XCircle,
  Clock,
  Plus,
  X,
} from "lucide-react";

const formatCurrency = (amount) => {
  if (!Number.isFinite(amount) || amount < 0) {
    return "Unavailable";
  }

  return `₹${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
};

// Booking status styles
const STATUS_STYLES = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-secondary-light text-secondary",
  completed: "bg-blue-100 text-blue-800",
  cancelled: "bg-red-100 text-red-800",
  expired: "bg-gray-100 text-gray-700",
};

// Convert a date to its calendar day in IST
const getISTDay = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Date(date.getTime() + 5.5 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
};

// Prefer the stored event day
const getEventDay = (booking) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(booking.eventDay || "")) {
    return booking.eventDay;
  }

  return getISTDay(booking.eventDate);
};

// Format booking date
const formatEventDate = (booking) => {
  const day = getEventDay(booking);

  if (!day) return "Date unavailable";

  const date = new Date(`${day}T00:00:00+05:30`);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

// Format cancellation deadline in IST
const formatDeadline = (value) => {
  if (!value) return "Unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unavailable";

  return (
    date.toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }) + " IST"
  );
};
// Display legacy midnight deadlines clearly
const formatCancellationDeadline = (booking) => {
  if (!booking.cancelDeadline) return "Unavailable";

  if (!booking.eventStartTime) {
    const date = new Date(booking.cancelDeadline);

    if (Number.isNaN(date.getTime())) {
      return "Unavailable";
    }

    const day = date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });

    return `midnight at the start of ${day} (IST)`;
  }

  return formatDeadline(booking.cancelDeadline);
};

// Format stored event time
const formatTime = (value) => {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value || "")) {
    return "Not provided";
  }

  const [hours, minutes] = value.split(":").map(Number);

  return `${hours % 12 || 12}:${String(minutes).padStart(
    2,
    "0",
  )} ${hours >= 12 ? "PM" : "AM"}`;
};

// Expired is a display status, not a database status
const getDisplayStatus = (booking, today) => {
  const eventDay = getEventDay(booking);

  if (booking.status === "pending" && eventDay && eventDay < today) {
    return "expired";
  }

  return booking.status;
};

// Customer-friendly cancellation messages
const getCancellationMessage = (booking) => {
  switch (booking.cancelledBy) {
    case "customer":
      return "Cancelled by you.";

    case "admin":
      return booking.cancelReason
        ? `Cancelled by the caterer: ${booking.cancelReason}`
        : "Cancelled by the caterer.";

    case "system":
      return "Request declined: date unavailable.";

    default:
      return booking.cancelReason || "";
  }
};

// Reusable booking status badge
const StatusBadge = ({ status }) => (
  <span
    className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium capitalize ${
      STATUS_STYLES[status] || "bg-gray-100 text-gray-700"
    }`}
  >
    {status || "Unknown"}
  </span>
);

// Reusable booking card
const BookingCard = ({
  booking,
  today,
  history,
  cancellingId,
  onView,
  onCancel,
}) => {
  const status = getDisplayStatus(booking, today);
  const canCancel = booking.canCancel === true;

  return (
    <article className="surface-card card-padding flex flex-col gap-4 min-w-0">
      {/* Booking heading */}
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-heading text-xl font-semibold text-ink wrap-break-word min-w-0">
          {booking.eventType}
        </h3>

        <StatusBadge status={status} />
      </div>

      {/* Event information */}
      <div className="space-y-2 text-sm text-muted">
        <p className="flex items-center gap-2">
          <CalendarDays
            className="w-4 h-4 shrink-0 text-secondary"
            aria-hidden="true"
          />
          {formatEventDate(booking)}
        </p>

        {!history && (
          <>
            <p className="flex items-start gap-2">
              <Clock
                className="w-4 h-4 shrink-0 text-secondary mt-0.5"
                aria-hidden="true"
              />

              <span>
                {booking.eventStartTime && booking.eventEndTime
                  ? `${formatTime(booking.eventStartTime)} – ${formatTime(
                      booking.eventEndTime,
                    )} IST`
                  : "Event timings not provided"}
              </span>
            </p>

            <p className="flex items-start gap-2">
              <MapPin
                className="w-4 h-4 shrink-0 text-secondary mt-0.5"
                aria-hidden="true"
              />

              <span className="wrap-break-word min-w-0">
                {booking.venue || "Venue not provided"}
              </span>
            </p>

            <p className="flex items-center gap-2">
              <Users
                className="w-4 h-4 shrink-0 text-secondary"
                aria-hidden="true"
              />
              {booking.guests ?? "—"} guests
            </p>
          </>
        )}
      </div>

      {/* Booking value */}
      <div className="border-t border-outline pt-4">
        <p className="text-xs text-muted mb-1">Total booking value</p>

        <p className="font-sans text-xl font-semibold tabular-nums text-ink">
          {formatCurrency(booking.totalPrice)}
        </p>
      </div>

      {/* Booking status information */}
      {status === "pending" && (
        <p className="bg-canvas border border-outline rounded-lg p-3 text-sm text-muted">
          Awaiting admin confirmation. Your event date is not reserved yet.
        </p>
      )}

      {status === "confirmed" && !history && (
        <div className="bg-canvas border border-outline rounded-lg p-3 text-sm space-y-1">
          <p className="font-medium text-secondary">
            Your event date is reserved.
          </p>

          {canCancel ? (
            <p className="text-muted">
              Cancel by: {formatCancellationDeadline(booking)}
            </p>
          ) : (
            <p className="text-muted">
              Online cancellation is closed. Contact the caterer if you need
              assistance.
            </p>
          )}
        </div>
      )}

      {status === "pending" && !canCancel && (
        <p className="text-sm text-muted">
          Online cancellation is closed. Please contact the caterer.
        </p>
      )}

      {status === "expired" && (
        <p className="text-sm text-muted">
          The event date has passed without confirmation.
        </p>
      )}

      {status === "cancelled" && getCancellationMessage(booking) && (
        <p className="text-sm text-muted wrap-break-word">
          {getCancellationMessage(booking)}
        </p>
      )}
      {/* Booking actions */}
      <div className="flex flex-wrap gap-3 mt-auto">
        <button
          type="button"
          onClick={() => onView(booking._id)}
          className="btn btn-outline flex-1"
        >
          <Eye className="w-4 h-4" aria-hidden="true" />
          View details
        </button>

        {canCancel && (
          <button
            type="button"
            onClick={() => onCancel(booking._id)}
            disabled={cancellingId !== null}
            className="btn flex-1 border border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <XCircle className="w-4 h-4" aria-hidden="true" />

            {cancellingId === booking._id ? "Cancelling..." : "Cancel"}
          </button>
        )}
      </div>
    </article>
  );
};

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const cancellationLock = useRef(false);
  const dialogRef = useRef(null);

  // Fetch customer bookings
  const fetchBookings = useCallback(async (signal) => {
    try {
      const res = await api.get("/bookings", { signal });

      if (signal?.aborted) return;

      if (!Array.isArray(res.data)) {
        throw new Error("Invalid booking response.");
      }

      setBookings(res.data);
      setError("");
    } catch (err) {
      if (signal?.aborted) return;

      console.error("Unable to fetch bookings:", err);

      setError("Unable to load your bookings. Please try again.");
      setSelectedId(null);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchBookings(controller.signal);

    return () => controller.abort();
  }, [fetchBookings]);

  // Always use the latest booking information in the modal
  const selectedBooking =
    bookings.find((booking) => booking._id === selectedId) || null;

  // Accessible native details dialog
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (selectedBooking && !dialog.open) {
      dialog.showModal();
    } else if (!selectedBooking && dialog.open) {
      dialog.close();
    }
  }, [selectedBooking]);

  // Prevent background scrolling while the modal is open
const isDetailsOpen = Boolean(selectedBooking);

useEffect(() => {
  if (!isDetailsOpen) return;

  const previousOverflow = document.body.style.overflow;

  document.body.style.overflow = "hidden";

  return () => {
    document.body.style.overflow = previousOverflow;
  };
}, [isDetailsOpen]);

  // Retry failed request
  const handleRetry = () => {
    setLoading(true);
    setError("");
    fetchBookings();
  };

  // Cancel booking
  const handleCancel = async (id) => {
    if (cancellationLock.current) return;

    const booking = bookings.find((item) => item._id === id);

    if (booking?.canCancel !== true) {
      toast.error("Online cancellation is closed for this booking.");
      return;
    }

    const confirmationMessage =
      booking.status === "confirmed"
        ? "Are you sure you want to cancel this confirmed booking? Your event date will no longer be reserved. This action cannot be undone."
        : "Are you sure you want to cancel this booking request? This action cannot be undone.";

    if (!window.confirm(confirmationMessage)) {
      return;
    }

    cancellationLock.current = true;
    setCancellingId(id);

    try {
      await api.delete(`/bookings/${id}`);

      toast.success("Booking cancelled successfully.");

      await fetchBookings();
    } catch (err) {
      console.error(err.response?.data || err);

      toast.error(err.response?.data?.message || "Failed to cancel booking.");

      if ([403, 404, 409].includes(err.response?.status)) {
        await fetchBookings();
      }
    } finally {
      cancellationLock.current = false;
      setCancellingId(null);
    }
  };

  // Separate upcoming bookings from booking history
  const today = getISTDay(Date.now());

  const upcomingBookings = bookings
    .filter((booking) => {
      const day = getEventDay(booking);

      return (
        ["pending", "confirmed"].includes(booking.status) &&
        (!day || day >= today)
      );
    })
    .sort((a, b) =>
      (getEventDay(a) || "9999-12-31").localeCompare(
        getEventDay(b) || "9999-12-31",
      ),
    );

  const upcomingIds = new Set(upcomingBookings.map((booking) => booking._id));

  // Sort booking history by most recent activity
  const historyBookings = bookings
    .filter((booking) => !upcomingIds.has(booking._id))
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt || 0).getTime() -
        new Date(a.updatedAt || a.createdAt || 0).getTime(),
    );

  const bookingGroups = [
    {
      title: "Upcoming bookings",
      bookings: upcomingBookings,
      history: false,
      emptyMessage: "You have no upcoming booking requests.",
    },
    {
      title: "Booking history",
      bookings: historyBookings,
      history: true,
      emptyMessage: "You have no past or cancelled bookings.",
    },
  ];

  return (
    <div className="bg-canvas min-h-screen text-ink">
      {/* Page Header */}
      <section className="border-b border-outline">
        <div className="page-container py-8 sm:py-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div>
              <p className="text-secondary text-xs uppercase tracking-widest font-semibold mb-3">
                Your events
              </p>

              <h1 className="page-heading mb-3">My bookings.</h1>

              <p className="body-text text-muted">
                Track your catering requests and manage your upcoming
                celebrations.
              </p>
            </div>

            <Link
              to="/booking"
              className="btn btn-primary shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Book an event
            </Link>
          </div>
        </div>
      </section>

      {/* Booking List Section */}
      <main className="page-container page-spacing space-y-10">
        {loading ? (
          <div className="surface-card card-padding text-center">
            <p className="muted-text" role="status">
              Loading your bookings...
            </p>
          </div>
        ) : error ? (
          <div className="surface-card card-padding text-center space-y-4">
            <p className="text-primary" role="alert">
              {error}
            </p>

            <button
              type="button"
              onClick={handleRetry}
              className="btn btn-outline"
            >
              Try again
            </button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="surface-card card-padding text-center space-y-4">
            <CalendarDays
              className="w-10 h-10 text-secondary mx-auto"
              aria-hidden="true"
            />

            <h2 className="section-heading">No bookings yet</h2>

            <p className="muted-text">
              Your catering requests will appear here once you book an event.
            </p>

            <Link to="/booking" className="btn btn-primary">
              Book your first event
            </Link>
          </div>
        ) : (
          bookingGroups.map((group) => (
            <section key={group.title} className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="section-heading">{group.title}</h2>

                <span className="text-sm text-muted shrink-0">
                  {group.bookings.length}{" "}
                  {group.bookings.length === 1 ? "booking" : "bookings"}
                </span>
              </div>

              {group.bookings.length === 0 ? (
                <div className="surface-card card-padding">
                  <p className="muted-text">{group.emptyMessage}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
                  {group.bookings.map((booking) => (
                    <BookingCard
                      key={booking._id}
                      booking={booking}
                      today={today}
                      history={group.history}
                      cancellingId={cancellingId}
                      onView={setSelectedId}
                      onCancel={handleCancel}
                    />
                  ))}
                </div>
              )}
            </section>
          ))
        )}
      </main>

      {/* Booking Details Modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="booking-details-heading"
        onCancel={(event) => {
          event.preventDefault();
          setSelectedId(null);
        }}
        className="fixed inset-0 m-auto w-11/12 max-w-xl max-h-[85dvh] overflow-y-auto overscroll-contain rounded-xl border border-outline bg-surface text-ink p-5 sm:p-8 backdrop:bg-black/60"
      >
        {selectedBooking && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <h2
                id="booking-details-heading"
                className="font-heading text-2xl font-semibold"
              >
                {selectedBooking.eventType} details
              </h2>

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close booking details"
                className="p-2 rounded-lg text-muted hover:bg-canvas cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <StatusBadge status={getDisplayStatus(selectedBooking, today)} />
            </div>

            {/* Event and contact details */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {[
                ["Event date", formatEventDate(selectedBooking)],
                ["Contact name", selectedBooking.fullName || "Not provided"],
                [
                  "Mobile number",
                  selectedBooking.phone
                    ? `+91 ${selectedBooking.phone}`
                    : "Not provided",
                ],
                ["Guests", selectedBooking.guests ?? "Not provided"],
                [
                  "Event start (IST)",
                  formatTime(selectedBooking.eventStartTime),
                ],
                ["Event end (IST)", formatTime(selectedBooking.eventEndTime)],
                [
                  "Food service (IST)",
                  formatTime(selectedBooking.foodServiceTime),
                ],
                ["Venue", selectedBooking.venue || "Not provided"],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-muted mb-1">{label}</dt>
                  <dd className="font-medium wrap-break-word">{value}</dd>
                </div>
              ))}
            </dl>

            {/* Selected Menu */}
            <div className="border-t border-outline pt-4 space-y-3">
              <h3 className="font-semibold">Selected menu</h3>

              {selectedBooking.menuSnapshot?.length > 0 ? (
                <ul className="divide-y divide-outline text-sm">
                  {selectedBooking.menuSnapshot.map((item) => (
                    <li
                      key={item.menuId}
                      className="flex justify-between gap-3 py-2"
                    >
                      <span className="wrap-break-word min-w-0">
                        {item.title}
                      </span>

                      <span className="text-muted shrink-0">
                        {formatCurrency(item.price)} / guest
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <>
                  <ul className="list-disc pl-5 text-sm">
                    {selectedBooking.menuIds?.length > 0 ? (
                      selectedBooking.menuIds.map((item) => (
                        <li key={item._id}>{item.title}</li>
                      ))
                    ) : (
                      <li>Menu details unavailable</li>
                    )}
                  </ul>

                  <p className="form-helper">
                    Historical dish prices are unavailable for this booking. Any
                    dish names shown are from current menu records.
                  </p>
                </>
              )}
            </div>

            {/* Total Booking Value */}
            <div className="bg-canvas rounded-lg border border-outline p-4">
              <p className="text-sm text-muted">Total booking value</p>

              <p className="font-sans text-xl font-semibold tabular-nums text-ink">
                {formatCurrency(selectedBooking.totalPrice)}
              </p>
            </div>

            {/* Cancellation information */}
            {["pending", "confirmed"].includes(selectedBooking.status) && (
              <div className="border border-outline rounded-lg p-4 space-y-2 text-sm">
                <h3 className="font-semibold">Cancellation information</h3>

                <p className="text-muted">
                  Deadline: {formatCancellationDeadline(selectedBooking)}
                </p>

                <p className="text-muted">
                  {selectedBooking.canCancel === true
                    ? "Online cancellation is available."
                    : "Online cancellation is closed. Contact the caterer for assistance."}
                </p>
              </div>
            )}

            {selectedBooking.status === "cancelled" &&
              getCancellationMessage(selectedBooking) && (
                <div className="border border-outline rounded-lg p-4 space-y-2 text-sm">
                  <h3 className="font-semibold">Cancellation details</h3>

                  <p className="text-muted wrap-break-word">
                    {getCancellationMessage(selectedBooking)}
                  </p>
                </div>
              )}

            {/* Additional Notes */}
            {selectedBooking.notes && (
              <div className="space-y-2">
                <h3 className="font-semibold text-sm">Additional notes</h3>

                <p className="text-sm text-muted whitespace-pre-wrap wrap-break-word">
                  {selectedBooking.notes}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="btn btn-primary w-full"
            >
              Close
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
};

export default MyBookings;
