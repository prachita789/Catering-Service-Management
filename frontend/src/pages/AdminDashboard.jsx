import { useEffect, useState, useCallback, useRef } from "react";
import api from "../api/axios";
import toast from "react-hot-toast";
import {
  LayoutDashboard,
  CalendarCheck,
  UtensilsCrossed,
  Users,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
  PackageCheck,
  Pencil,
  Plus,
  X,
  IndianRupee,
  RefreshCw,
  LogOut,
} from "lucide-react";
import { useAuth } from "../context/useAuth";

// ─── Sidebar nav items ────────────────────────────────────────
const NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "bookings", label: "Bookings", icon: CalendarCheck },
  { id: "menus", label: "Menu", icon: UtensilsCrossed },
  { id: "users", label: "Users", icon: Users },
];

// ─── Status badge helper ──────────────────────────────────────
function Badge({ label, color }) {
  const colors = {
    yellow: "bg-yellow-100 text-yellow-700",
    green: "bg-green-100 text-green-700",
    red: "bg-red-100 text-red-700",
    blue: "bg-blue-100 text-blue-700",
    purple: "bg-purple-100 text-purple-700",
    teal: "bg-teal-100 text-teal-700",
    gray: "bg-gray-100 text-muted",
  };
  return (
    <span
      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${colors[color] || colors.gray}`}
    >
      {label}
    </span>
  );
}

function statusColor(s) {
  const map = {
    pending: "yellow",
    confirmed: "teal",
    completed: "green",
    cancelled: "red",
  };

  return map[s?.toLowerCase()] || "gray";
}

function hasEventDayPassed(eventDate) {
  if (!eventDate) return false;

  const date = new Date(eventDate);

  if (Number.isNaN(date.getTime())) return false;

  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = dateParts.find((p) => p.type === "year").value;
  const month = dateParts.find((p) => p.type === "month").value;
  const day = dateParts.find((p) => p.type === "day").value;

  const todayStart = new Date(`${year}-${month}-${day}T00:00:00+05:30`);

  return date < todayStart;
}

// ─── Stat card ────────────────────────────────────────────────
function StatCard({ title, value, icon: Icon, accent, delay }) {
  return (
    <div
      className="bg-white rounded-2xl p-5 border border-outline shadow-sm hover:shadow-md transition-all duration-300"
      style={{ animationDelay: delay, animation: "fadeUp 0.4s ease both" }}
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold text-muted uppercase tracking-wider">
          {title}
        </p>
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center ${accent}`}
        >
          <Icon className="w-4 h-4 text-white" />
        </div>
      </div>
      <p className="text-3xl font-bold text-ink">{value ?? "—"}</p>
    </div>
  );
}

// ─── Section wrapper ──────────────────────────────────────────
function Section({ title, action, children }) {
  return (
    <div className="bg-white rounded-2xl border border-outline shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-outline">
        <h2 className="font-bold text-ink text-lg">{title}</h2>
        {action}
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </div>
  );
}

// ─── Scrollable table wrapper ─────────────────────────────────
function Table({ heads, children, empty }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-outline">
            {heads.map((h) => (
              <th
                key={h}
                className="text-left py-3 px-3 text-xs font-semibold text-muted uppercase tracking-wide whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
      {empty && <p className="text-center text-muted py-10 text-sm">{empty}</p>}
    </div>
  );
}

// ─── Pagination controls ───────────────────────
function Pagination({ pagination, onPageChange, disabled }) {
  const { page, per, total, pages } = pagination;

  const start = total === 0 || page > pages ? 0 : (page - 1) * per + 1;

  const end = start === 0 ? 0 : Math.min(page * per, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-outline">
      <p className="text-sm text-muted">
        Showing {start}–{end} of {total} records
      </p>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={disabled || page <= 1}
          className="px-3 py-2 text-sm border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Previous
        </button>

        <span className="text-sm text-muted">
          Page {pages === 0 ? 0 : page} of {pages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={disabled || page >= pages}
          className="px-3 py-2 text-sm border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>
  );
}

// ─── Modal wrapper ────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="admin-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto w-11/12 max-w-xl max-h-[85dvh] overflow-y-auto overscroll-contain rounded-xl border border-outline bg-surface text-ink backdrop:bg-black/60"
    >
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-outline">
        <h3
          id="admin-modal-title"
          className="font-heading text-2xl font-semibold"
        >
          {title}
        </h3>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="p-2 rounded-lg text-muted hover:bg-canvas cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-6">{children}</div>
    </dialog>
  );
}
// ─── Input helper ─────────────────────────────────────────────
function Field({ label, as: Tag = "input", ...rest }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <Tag
        {...rest}
        className="w-full border border-gray-300 px-3 py-2.5 rounded-lg text-sm focus:ring-2 focus:ring-secondary focus:outline-none"
      />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════
export default function AdminDashboard() {
  const { logout } = useAuth();
  const [active, setActive] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [bookingStatusFilter, setBookingStatusFilter] = useState("");
  const [bookingDateInput, setBookingDateInput] = useState("");

  const bookingDateFilter = /^[1-9]\d{3}-\d{2}-\d{2}$/.test(bookingDateInput)
    ? bookingDateInput
    : "";
  const [bookingPagination, setBookingPagination] = useState({
    page: 1,
    per: 5,
    total: 0,
    pages: 0,
  });
  const [reservedEventDays, setReservedEventDays] = useState(null);
  const [menus, setMenus] = useState([]);
  const [users, setUsers] = useState([]);
  const [userPagination, setUserPagination] = useState({
    page: 1,
    per: 2,
    total: 0,
    pages: 0,
  });
  const [loading, setLoading] = useState(false);
  const loadRequestId = useRef(0);
  const [updatingBooking, setUpdatingBooking] = useState(null);
  const bookingUpdateLock = useRef(false);
  const [updatingMenu, setUpdatingMenu] = useState(null);
  const menuUpdateLock = useRef(false);

  // Booking cancellation modal state
  const [cancellationBooking, setCancellationBooking] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  // Booking details modal state
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Menu modal state
  const [menuModal, setMenuModal] = useState(false);
  const [editMenu, setEditMenu] = useState(null);
  const [menuForm, setMenuForm] = useState({
    title: "",
    category: "",
    price: "",
    description: "",
    image: "",
    dietaryType: "Unknown",
    isFeatured: false,
  });

  const [savingMenu, setSavingMenu] = useState(false);

  // ── Loaders ──────────────────────────────────────────────────

  const load = useCallback(
    async (section, page = 1) => {
      const requestId = ++loadRequestId.current;

      setLoading(true);

      try {
        if (section === "overview") {
          const { data } = await api.get("/admin/overview");

          if (requestId !== loadRequestId.current) return;

          setOverview(data);
        } else if (section === "bookings") {
          setReservedEventDays(null);

          const { data } = await api.get("/admin/bookings", {
            params: {
              page,
              per: 5,
              ...(bookingStatusFilter && {
                status: bookingStatusFilter,
              }),
              ...(bookingDateFilter && {
                date: bookingDateFilter,
              }),
            },
          });

          if (requestId !== loadRequestId.current) return;

          setBookings(data.items);

          setBookingPagination({
            page: data.page,
            per: data.per,
            total: data.total,
            pages: data.pages,
          });

          setReservedEventDays(
            Array.isArray(data.reservedEventDays)
              ? data.reservedEventDays
              : null,
          );
        } else if (section === "menus") {
          const { data } = await api.get("/menus/all");

          if (requestId !== loadRequestId.current) return;

          setMenus(data);
        } else if (section === "users") {
          const { data } = await api.get("/admin/users", {
            params: {
              page,
              per: 2,
            },
          });

          if (requestId !== loadRequestId.current) return;

          setUsers(data.items);

          setUserPagination({
            page: data.page,
            per: data.per,
            total: data.total,
            pages: data.pages,
          });
        }
      } catch (err) {
        if (requestId !== loadRequestId.current) return;

        if (section === "bookings") {
          setReservedEventDays(null);
        }

        toast.error(`Failed to load ${section}.`);
        console.error(err);
      } finally {
        if (requestId === loadRequestId.current) {
          setLoading(false);
        }
      }
    },
    [bookingStatusFilter, bookingDateFilter],
  );

  useEffect(() => {
    load(active);
  }, [active, load]);

  async function updateBookingStatus(id, status, reason = "") {
    if (bookingUpdateLock.current || loading) return;

    const trimmedReason = reason.trim();

    if (
      status === "cancelled" &&
      (!trimmedReason || trimmedReason.length > 500)
    ) {
      toast.error("Please provide a cancellation reason (1–500 characters).");
      return;
    }

    bookingUpdateLock.current = true;
    setUpdatingBooking({ id, status });

    try {
      const payload = { status };

      if (status === "cancelled") {
        payload.cancelReason = trimmedReason;
      }

      const { data } = await api.patch(`/admin/bookings/${id}/status`, payload);

      setBookings((previous) =>
        previous.map((booking) =>
          booking._id === id
            ? {
                ...booking,
                status: data.status,
                cancelReason: data.cancelReason,
                cancelledBy: data.cancelledBy,
              }
            : booking,
        ),
      );

      if (status === "cancelled") {
        setCancellationBooking(null);
        setCancelReason("");
      }

      toast.success(`Booking marked as ${status}`);

      // Report automatically cancelled competing requests
      if (status === "confirmed" && data.autoCancelledCount > 0) {
        toast.success(
          `${data.autoCancelledCount} competing booking request(s) cancelled.`,
        );
      }

      // Handle partial success reported by the backend
      if (data.warning) {
        toast(data.warning, {
          icon: "⚠️",
          duration: 8000,
        });
      }

      await load("bookings", 1);
    } catch (err) {
      console.error(err.response?.data || err);

      toast.error(err.response?.data?.message || "Failed to update booking.");

      if ([404, 409].includes(err.response?.status)) {
        setCancellationBooking(null);
        setCancelReason("");

        await load("bookings", 1);
      }
    } finally {
      bookingUpdateLock.current = false;
      setUpdatingBooking(null);
    }
  }

  // ── Menu CRUD ─────────────────────────────────────────────────
  function openAddMenu() {
    setEditMenu(null);

    setMenuForm({
      title: "",
      category: "",
      price: "",
      description: "",
      image: "",
      dietaryType: "Unknown",
      isFeatured: false,
    });

    setMenuModal(true);
  }

  function openEditMenu(menu) {
    setEditMenu(menu);

    setMenuForm({
      title: menu.title,
      category: menu.category,
      price: menu.price,
      description: menu.description || "",
      image: menu.image || "",
      dietaryType: menu.dietaryType || "Unknown",
      isFeatured: menu.isFeatured === true,
    });

    setMenuModal(true);
  }

  async function saveMenu() {
    if (menuUpdateLock.current || loading) return;

    const title = menuForm.title.trim();
    const category = menuForm.category.trim();
    const price = Number(menuForm.price);

    if (!title || !category) {
      toast.error("Dish name and category are required.");
      return;
    }

    if (
      String(menuForm.price).trim() === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      toast.error("Please enter a valid non-negative price.");
      return;
    }

    const payload = {
      ...menuForm,
      title,
      category,
      price,
      description: menuForm.description.trim(),
      image: menuForm.image.trim(),
    };

    menuUpdateLock.current = true;
    setSavingMenu(true);

    try {
      if (editMenu) {
        await api.put(`/menus/${editMenu._id}`, payload);
        toast.success("Menu item updated successfully.");
      } else {
        await api.post("/menus", payload);
        toast.success("Menu item added successfully.");
      }

      setMenuModal(false);
      await load("menus");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save menu item.");
    } finally {
      menuUpdateLock.current = false;
      setSavingMenu(false);
    }
  }

  async function toggleMenuAvailability(menu) {
    if (menuUpdateLock.current || loading) return;

    const nextAvailability = !menu.isAvailable;
    const action = nextAvailability ? "reactivate" : "deactivate";

    if (!window.confirm(`Are you sure you want to ${action} ${menu.title}?`)) {
      return;
    }

    menuUpdateLock.current = true;

    setUpdatingMenu({
      id: menu._id,
      isAvailable: nextAvailability,
    });

    try {
      const { data } = await api.put(`/menus/${menu._id}`, {
        isAvailable: nextAvailability,
      });

      setMenus((previous) =>
        previous.map((item) => (item._id === menu._id ? data : item)),
      );

      toast.success(`Dish ${action}d successfully.`);

      await load("menus");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to update dish availability.",
      );
    } finally {
      menuUpdateLock.current = false;
      setUpdatingMenu(null);
    }
  }

  // ── Logout ──
  function handleLogout() {
    logout({ redirectToLogin: true });
  }

  // ─────────────────────────────────────────────────────────────
  //  RENDER PANELS
  // ─────────────────────────────────────────────────────────────

  function renderOverview() {
    const stats = [
      {
        title: "Total Booking Value",
        value:
          overview?.totalBookingValue != null
            ? `₹${overview.totalBookingValue.toLocaleString("en-IN")}`
            : "—",
        icon: IndianRupee,
        accent: "bg-primary",
        delay: "0ms",
      },
      {
        title: "Total Bookings",
        value: overview?.totalBookings,
        icon: CalendarCheck,
        accent: "bg-blue-500",
        delay: "60ms",
      },
      {
        title: "Pending",
        value: overview?.pending,
        icon: Clock,
        accent: "bg-yellow-500",
        delay: "120ms",
      },
      {
        title: "Confirmed",
        value: overview?.confirmed,
        icon: CheckCircle,
        accent: "bg-teal-500",
        delay: "180ms",
      },
      {
        title: "Completed",
        value: overview?.completed,
        icon: PackageCheck,
        accent: "bg-green-500",
        delay: "240ms",
      },
      {
        title: "Cancelled",
        value: overview?.cancelled,
        icon: XCircle,
        accent: "bg-red-400",
        delay: "300ms",
      },
      {
        title: "Upcoming (14d)",
        value: overview?.upcomingCount,
        icon: TrendingUp,
        accent: "bg-purple-500",
        delay: "360ms",
      },
    ];
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {stats.map((s) => (
            <StatCard key={s.title} {...s} />
          ))}
        </div>

        {/* Quick tips */}
        <div className="bg-secondary-light border border-outline rounded-2xl p-5">
          <p className="font-semibold text-primary mb-3">
            📋 Admin Quick Guide
          </p>
          <ul className="text-sm text-primary space-y-1.5">
            <li>
              • <strong>Bookings</strong> — View and manage customer bookings.
            </li>
            <li>
              • <strong>Menu</strong> — Add dishes, update details, and manage
              dish availability.
            </li>
            <li>
              • <strong>Users</strong> — View all registered customers and their
              details.
            </li>
          </ul>
        </div>
      </div>
    );
  }

  function getConfirmationBlockReason(booking) {
    if (!booking.eventDay) {
      return "Event date unavailable";
    }

    if (hasEventDayPassed(booking.eventDate)) {
      return "Event date has passed";
    }

    if (reservedEventDays === null) {
      return loading
        ? "Checking availability..."
        : "Availability unavailable. Refresh bookings.";
    }

    if (reservedEventDays.includes(booking.eventDay)) {
      return "Date already booked";
    }

    return "";
  }

  function renderBookings() {
    return (
      <Section
        title="All Bookings"
        action={
          <button
            onClick={() => load("bookings", bookingPagination.page)}
            disabled={loading || updatingBooking !== null}
            className="flex items-center gap-1.5 text-sm text-primary hover:text-primary transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        }
      >
        {/* Booking Filters */}
        <div className="flex flex-wrap items-end gap-4 mb-6">
          <div className="w-full sm:w-48">
            <label htmlFor="bookingStatusFilter" className="form-label">
              Booking status
            </label>

            <select
              id="bookingStatusFilter"
              value={bookingStatusFilter}
              onChange={(e) => setBookingStatusFilter(e.target.value)}
              disabled={loading || updatingBooking !== null}
              className="form-input"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="w-full sm:w-48">
            <label htmlFor="bookingDateFilter" className="form-label">
              Event date
            </label>

            <input
              id="bookingDateFilter"
              type="date"
              value={bookingDateInput}
              onChange={(e) => setBookingDateInput(e.target.value)}
              disabled={updatingBooking !== null}
              className="form-input"
            />
          </div>

          <button
            type="button"
            disabled={
              loading ||
              updatingBooking !== null ||
              (!bookingStatusFilter && !bookingDateInput)
            }
            onClick={() => {
              setBookingStatusFilter("");
              setBookingDateInput("");
            }}
            className="btn btn-outline"
          >
            Clear filters
          </button>
        </div>
        <Table
          heads={[
            "Client",
            "Event",
            "Date",
            "Guests",
            "Amount",
            "Status",
            "Actions",
          ]}
          empty={
            !loading && bookings.length === 0 ? "No bookings found." : undefined
          }
        >
          {bookings.map((b) => (
            <tr
              key={b._id}
              className="border-b border-gray-50 hover:bg-gray-50/50 transition"
            >
              <td className="py-3 px-3 font-medium text-ink">{b.fullName}</td>
              <td className="py-3 px-3 text-muted">{b.eventType}</td>
              <td className="py-3 px-3 text-muted whitespace-nowrap">
                {new Date(b.eventDate).toLocaleDateString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </td>
              <td className="py-3 px-3 text-muted">{b.guests}</td>
              <td className="py-3 px-3 font-semibold text-primary">
                {Number.isFinite(b.totalPrice) && b.totalPrice >= 0
                  ? `₹${b.totalPrice.toLocaleString("en-IN")}`
                  : "Unavailable"}
              </td>
              <td className="py-3 px-3">
                <Badge label={b.status} color={statusColor(b.status)} />
              </td>
              <td className="py-3 px-3">
                <div
                  className="
    flex w-28 flex-col gap-2
    xl:w-max xl:flex-row xl:items-start xl:gap-3
    [&_button]:min-h-11
    [&_button]:w-28
    [&_button]:whitespace-nowrap
    [&_span]:max-w-28
    [&_span]:text-center
    [&_span]:whitespace-normal
  "
                >
                  <button
                    type="button"
                    onClick={() => setSelectedBooking(b)}
                    disabled={loading || updatingBooking !== null}
                    className="text-xs px-2.5 py-1 rounded-lg border border-outline text-primary hover:bg-canvas transition font-medium disabled:opacity-50"
                  >
                    View details
                  </button>
                  {b.status === "pending" && (
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => updateBookingStatus(b._id, "confirmed")}
                        disabled={
                          loading ||
                          updatingBooking !== null ||
                          Boolean(getConfirmationBlockReason(b))
                        }
                        className="text-xs px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {updatingBooking?.id === b._id &&
                        updatingBooking?.status === "confirmed"
                          ? "Confirming..."
                          : "Confirm"}
                      </button>

                      {getConfirmationBlockReason(b) && (
                        <span className="text-xs text-muted">
                          {getConfirmationBlockReason(b)}
                        </span>
                      )}
                    </div>
                  )}

                  {b.status === "confirmed" &&
                    hasEventDayPassed(b.eventDate) && (
                      <button
                        onClick={() => updateBookingStatus(b._id, "completed")}
                        disabled={loading || updatingBooking !== null}
                        className="text-xs px-2.5 py-1 rounded-lg bg-green-50 text-green-700 hover:bg-green-100 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {updatingBooking?.id === b._id &&
                        updatingBooking?.status === "completed"
                          ? "Completing..."
                          : "Complete"}
                      </button>
                    )}

                  {(b.status === "pending" || b.status === "confirmed") && (
                    <button
                      onClick={() => {
                        setCancellationBooking(b);
                        setCancelReason("");
                      }}
                      disabled={loading || updatingBooking !== null}
                      className="text-xs px-2.5 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {updatingBooking?.id === b._id &&
                      updatingBooking?.status === "cancelled"
                        ? "Cancelling..."
                        : "Cancel"}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </Table>
        <Pagination
          pagination={bookingPagination}
          onPageChange={(page) => load("bookings", page)}
          disabled={loading || updatingBooking !== null}
        />
        {loading && (
          <p className="text-center text-muted py-6 text-sm">Loading...</p>
        )}

        {/* Booking Details Modal */}
        {selectedBooking && (
          <Modal
            title={`${selectedBooking.eventType} details`}
            onClose={() => setSelectedBooking(null)}
          >
            <div className="space-y-5">
              <Badge
                label={selectedBooking.status}
                color={statusColor(selectedBooking.status)}
              />

              {/* Customer and event information */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {[
                  ["Contact name", selectedBooking.fullName],
                  ["Account email", selectedBooking.user?.email],
                  [
                    "Mobile number",
                    selectedBooking.phone
                      ? `+91 ${selectedBooking.phone}`
                      : null,
                  ],
                  [
                    "Event date",
                    selectedBooking.eventDate
                      ? new Date(selectedBooking.eventDate).toLocaleDateString(
                          "en-IN",
                          {
                            timeZone: "Asia/Kolkata",
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          },
                        )
                      : null,
                  ],
                  ["Event start (IST)", selectedBooking.eventStartTime],
                  ["Event end (IST)", selectedBooking.eventEndTime],
                  ["Food service (IST)", selectedBooking.foodServiceTime],
                  ["Number of guests", selectedBooking.guests],
                  ["Venue", selectedBooking.venue],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-muted mb-1">{label}</dt>
                    <dd className="font-medium wrap-break-word">
                      {value ?? "Not provided"}
                    </dd>
                  </div>
                ))}
              </dl>

              {/* Selected menu */}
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
                          ₹{item.price.toLocaleString("en-IN")} / guest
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
                      Historical dish prices are unavailable.
                    </p>
                  </>
                )}
              </div>

              {/* Total booking value */}
              <div className="bg-canvas border border-outline rounded-lg p-4">
                <p className="text-sm text-muted">Total booking value</p>

                <p className="font-sans text-xl font-semibold tabular-nums text-ink">
                  {Number.isFinite(selectedBooking.totalPrice)
                    ? `₹${selectedBooking.totalPrice.toLocaleString("en-IN")}`
                    : "Unavailable"}
                </p>
              </div>

              {/* Date conflict warning */}
              {selectedBooking.hasDateConflict && (
                <p className="text-sm text-red-700 bg-red-50 rounded-lg p-3">
                  Another booking is already confirmed for this date.
                </p>
              )}

              {/* Cancellation information */}
              {selectedBooking.status === "cancelled" && (
                <div className="border border-outline rounded-lg p-4 space-y-2">
                  <h3 className="font-semibold">Cancellation details</h3>

                  <p className="text-sm text-muted">
                    Cancelled by:{" "}
                    {selectedBooking.cancelledBy || "Not recorded"}
                  </p>

                  <p className="text-sm text-muted wrap-break-word">
                    Reason: {selectedBooking.cancelReason || "Not recorded"}
                  </p>
                </div>
              )}

              {/* Additional notes */}
              {selectedBooking.notes && (
                <div className="space-y-2">
                  <h3 className="font-semibold">Additional notes</h3>

                  <p className="text-sm text-muted whitespace-pre-wrap wrap-break-word">
                    {selectedBooking.notes}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="btn btn-primary w-full"
              >
                Close
              </button>
            </div>
          </Modal>
        )}
        {/* Booking Cancellation Modal */}
        {cancellationBooking && (
          <Modal
            title="Cancel booking"
            onClose={() => {
              if (!bookingUpdateLock.current) {
                setCancellationBooking(null);
                setCancelReason("");
              }
            }}
          >
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();

                updateBookingStatus(
                  cancellationBooking._id,
                  "cancelled",
                  cancelReason,
                );
              }}
            >
              <div className="bg-canvas border border-outline rounded-lg p-4 space-y-1">
                <p className="font-semibold text-ink">
                  {cancellationBooking.fullName}
                </p>

                <p className="text-sm text-muted">
                  {cancellationBooking.eventType}
                </p>

                <p className="text-sm text-muted">
                  {new Date(cancellationBooking.eventDate).toLocaleDateString(
                    "en-IN",
                    {
                      timeZone: "Asia/Kolkata",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    },
                  )}
                </p>
              </div>

              <p className="text-sm text-muted">
                The cancellation reason will be visible to the customer. This
                action cannot be undone.
              </p>

              <div>
                <label htmlFor="cancelReason" className="form-label">
                  Cancellation reason
                </label>

                <textarea
                  id="cancelReason"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  rows={4}
                  maxLength={500}
                  required
                  disabled={updatingBooking !== null}
                  placeholder="Explain why this booking is being cancelled..."
                  className="form-input resize-y"
                  aria-describedby="cancel-reason-counter"
                />

                <p
                  id="cancel-reason-counter"
                  className="text-xs text-muted text-right mt-1"
                >
                  {cancelReason.length}/500
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={updatingBooking !== null}
                  onClick={() => {
                    setCancellationBooking(null);
                    setCancelReason("");
                  }}
                  className="btn btn-outline flex-1"
                >
                  Keep booking
                </button>

                <button
                  type="submit"
                  disabled={
                    loading || updatingBooking !== null || !cancelReason.trim()
                  }
                  className="btn flex-1 bg-red-700 text-white hover:bg-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updatingBooking ? "Cancelling..." : "Confirm cancellation"}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </Section>
    );
  }

  function renderMenus() {
    const CATEGORIES = [
      "Starters",
      "Main Course",
      "Rice & Biryani",
      "Breads & Dal",
      "Desserts",
      "Beverages",
      "Non-Veg Specials",
    ];
    return (
      <Section
        title="Menu Management"
        action={
          <button
            onClick={openAddMenu}
            disabled={loading || updatingMenu !== null}
            className="flex items-center gap-2 bg-primary text-white text-sm px-4 py-2 rounded-lg hover:bg-primary/90 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" /> Add Dish
          </button>
        }
      >
        {loading ? (
          <p className="text-center text-muted py-10 text-sm">Loading...</p>
        ) : menus.length === 0 ? (
          <p className="text-center text-muted py-10 text-sm">
            No menu items yet. Add your first dish!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
            {menus.map((m) => (
              <div
                key={m._id}
                className="bg-white rounded-xl shadow-md hover:shadow-2xl hover:scale-105 transition-all duration-300 overflow-hidden"
              >
                {m.image && (
                  <img
                    src={m.image}
                    alt={m.title}
                    className="h-56 w-full object-cover"
                  />
                )}
                <div className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                    <h3 className="font-semibold text-lg text-ink leading-snug min-w-0 wrap-break-word">
                      {m.title}
                    </h3>
                    <span className="font-bold text-primary whitespace-nowrap">
                      ₹{m.price}
                    </span>
                  </div>
                  <p className="text-xs text-primary font-medium mb-1">
                    {m.category}
                  </p>
                  <div className="mb-2">
                    <Badge
                      label={m.isAvailable ? "Active" : "Inactive"}
                      color={m.isAvailable ? "green" : "gray"}
                    />
                  </div>
                  {m.description && (
                    <p className="text-muted text-sm line-clamp-2">
                      {m.description}
                    </p>
                  )}
                  <div className="	flex flex-wrap gap-2 mt-4">
                    <button
                      onClick={() => openEditMenu(m)}
                      disabled={loading || updatingMenu !== null}
                      className="flex-1 flex items-center justify-center gap-1.5 text-sm py-2 rounded-lg border border-outline text-primary hover:bg-secondary-light transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => toggleMenuAvailability(m)}
                      disabled={loading || updatingMenu !== null}
                      className={`flex-1 flex items-center justify-center gap-1.5 text-sm py-2 rounded-lg border transition font-medium disabled:opacity-50 disabled:cursor-not-allowed ${
                        m.isAvailable
                          ? "border-red-200 text-red-600 hover:bg-red-50"
                          : "border-green-200 text-green-700 hover:bg-green-50"
                      }`}
                    >
                      {updatingMenu?.id === m._id
                        ? updatingMenu.isAvailable
                          ? "Reactivating..."
                          : "Deactivating..."
                        : m.isAvailable
                          ? "Deactivate"
                          : "Reactivate"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add/Edit Modal */}
        {menuModal && (
          <Modal
            title={editMenu ? "Edit Menu Item" : "Add New Dish"}
            onClose={() => {
              if (!menuUpdateLock.current) {
                setMenuModal(false);
              }
            }}
          >
            <fieldset disabled={savingMenu} className="space-y-4">
              <Field
                label="Dish Name *"
                value={menuForm.title}
                onChange={(e) =>
                  setMenuForm((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="e.g. Paneer Butter Masala"
              />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category *
                </label>
                <select
                  value={menuForm.category}
                  onChange={(e) =>
                    setMenuForm((p) => ({ ...p, category: e.target.value }))
                  }
                  className="w-full border border-gray-300 px-3 py-2.5 rounded-lg text-sm focus:ring-2 focus:ring-secondary focus:outline-none"
                >
                  <option value="">-- Select Category --</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <Field
                label="Price (₹) *"
                type="number"
                value={menuForm.price}
                onChange={(e) =>
                  setMenuForm((p) => ({ ...p, price: e.target.value }))
                }
                placeholder="e.g. 250"
              />
              <Field
                label="Image URL"
                value={menuForm.image}
                onChange={(e) =>
                  setMenuForm((p) => ({ ...p, image: e.target.value }))
                }
                placeholder="https://..."
              />
              <Field
                as="textarea"
                label="Description"
                rows={3}
                value={menuForm.description}
                onChange={(e) =>
                  setMenuForm((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Short description of the dish..."
              />
              <div>
                <label htmlFor="menuDietaryType" className="form-label">
                  Dietary type
                </label>

                <select
                  id="menuDietaryType"
                  value={menuForm.dietaryType}
                  onChange={(e) =>
                    setMenuForm((prev) => ({
                      ...prev,
                      dietaryType: e.target.value,
                    }))
                  }
                  className="form-input"
                >
                  <option value="Unknown">Not specified</option>
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                  <option value="Vegan">Vegan</option>
                  <option value="Eggetarian">Eggetarian</option>
                </select>
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={menuForm.isFeatured}
                  onChange={(e) =>
                    setMenuForm((prev) => ({
                      ...prev,
                      isFeatured: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-secondary"
                />

                <span className="text-sm font-medium text-ink">
                  Feature this dish on the Home page
                </span>
              </label>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setMenuModal(false)}
                  className="flex-1 py-2.5 rounded-lg border border-gray-200 text-muted hover:bg-gray-50 transition text-sm font-medium"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={saveMenu}
                  className="flex-1 py-2.5 rounded-lg bg-primary text-white hover:bg-primary/90 transition text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {savingMenu
                    ? "Saving..."
                    : editMenu
                      ? "Save Changes"
                      : "Add Dish"}
                </button>
              </div>
            </fieldset>
          </Modal>
        )}
      </Section>
    );
  }

  function renderUsers() {
    return (
      <Section
        title="All Users"
        action={
          <button
            onClick={() => load("users", userPagination.page)}
            disabled={loading}
            className="flex items-center gap-1.5 text-sm text-primary hover:text-primary transition"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        }
      >
        <Table
          heads={["Name", "Email", "Role", "Joined"]}
          empty={!loading && users.length === 0 ? "No users found." : undefined}
        >
          {users.map((u) => (
            <tr
              key={u._id}
              className="border-b border-gray-50 hover:bg-gray-50/50 transition"
            >
              <td className="py-3 px-3 font-medium text-ink">{u.name}</td>
              <td className="py-3 px-3 text-muted">{u.email}</td>
              <td className="py-3 px-3">
                <Badge
                  label={u.role || "user"}
                  color={u.role === "admin" ? "amber" : "gray"}
                />
              </td>
              <td className="py-3 px-3 text-muted text-xs">
                {new Date(u.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </td>
            </tr>
          ))}
        </Table>
        <Pagination
          pagination={userPagination}
          onPageChange={(page) => load("users", page)}
          disabled={loading}
        />
        {loading && (
          <p className="text-center text-muted py-6 text-sm">Loading...</p>
        )}
      </Section>
    );
  }

  const panelMap = {
    overview: renderOverview,
    bookings: renderBookings,
    menus: renderMenus,
    users: renderUsers,
  };

  // ─────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-canvas text-ink">
      {/* ── SIDEBAR ── */}
      <aside className="w-full lg:w-60 bg-white border-b lg:border-b-0 lg:border-r border-outline flex flex-col shadow-sm shrink-0">
        {/* Logo */}
        <div className="px-6 py-5 border-b border-outline">
          <p className="font-heading text-3xl font-bold text-primary">
            CaterEase
          </p>

          <p className="text-xs text-muted mt-1">Admin Panel</p>
        </div>

        {/* Nav */}
        <nav className="grid grid-cols-2 sm:grid-cols-4 lg:flex lg:flex-col lg:flex-1 gap-2 px-3 py-3 lg:py-4">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActive(id)}
              disabled={
                updatingBooking !== null || updatingMenu !== null || savingMenu
              }
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                active === id
                  ? "bg-primary text-white shadow-sm"
                  : "text-muted hover:bg-secondary-light hover:text-primary"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <div className="	flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="bg-white border-b border-outline px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-ink capitalize">
              {NAV.find((n) => n.id === active)?.label}
            </h1>
            <p className="text-xs text-muted">Manage your catering business</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-outline shrink-0"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Logout
          </button>
        </header>

        {/* Panel */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div key={active} style={{ animation: "fadeUp 0.3s ease" }}>
            {panelMap[active]?.()}
          </div>
        </main>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
