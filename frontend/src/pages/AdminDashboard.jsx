import React, { useEffect, useState, useCallback, useRef } from "react";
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
import { useAuth } from "../context/AuthContext";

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
    gray: "bg-gray-100 text-gray-600",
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
      className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300"
      style={{ animationDelay: delay, animation: "fadeUp 0.4s ease both" }}
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
          {title}
        </p>
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center ${accent}`}
        >
          <Icon className="w-4 h-4 text-white" />
        </div>
      </div>
      <p className="text-3xl font-bold text-gray-800">{value ?? "—"}</p>
    </div>
  );
}

// ─── Section wrapper ──────────────────────────────────────────
function Section({ title, action, children }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
        <h2 className="font-bold text-gray-800 text-lg">{title}</h2>
        {action}
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

// ─── Scrollable table wrapper ─────────────────────────────────
function Table({ heads, children, empty }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100">
            {heads.map((h) => (
              <th
                key={h}
                className="text-left py-3 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wide whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
      {empty && (
        <p className="text-center text-gray-400 py-10 text-sm">{empty}</p>
      )}
    </div>
  );
}

// ─── Pagination controls ───────────────────────
function Pagination({ pagination, onPageChange, disabled }) {
  const { page, per, total, pages } = pagination;

  const start = total === 0 || page > pages ? 0 : (page - 1) * per + 1;

  const end = start === 0 ? 0 : Math.min(page * per, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-gray-100">
      <p className="text-sm text-gray-500">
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

        <span className="text-sm text-gray-600">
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
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="font-bold text-gray-800">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// ─── Input helper ─────────────────────────────────────────────
function Field({ label, ...props }) {
  const Tag = props.as || "input";
  const { as, ...rest } = props;
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <Tag
        {...rest}
        className="w-full border border-gray-300 px-3 py-2.5 rounded-lg text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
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

  // Menu modal state
  const [menuModal, setMenuModal] = useState(false);
  const [editMenu, setEditMenu] = useState(null);
  const [menuForm, setMenuForm] = useState({
    title: "",
    category: "",
    price: "",
    description: "",
    image: "",
  });

  // ── Loaders ──────────────────────────────────────────────────

  const load = useCallback(async (section, page = 1) => {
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
          Array.isArray(data.reservedEventDays) ? data.reservedEventDays : null,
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
  }, []);

  useEffect(() => {
    load(active);
  }, [active, load]);

  async function updateBookingStatus(id, status) {
    if (bookingUpdateLock.current || loading) return;

    if (
      status === "cancelled" &&
      !window.confirm("Are you sure you want to cancel this booking?")
    ) {
      return;
    }

    bookingUpdateLock.current = true;
    setUpdatingBooking({ id, status });

    try {
      const { data } = await api.patch(`/admin/bookings/${id}/status`, {
        status,
      });

      setBookings((previous) =>
        previous.map((booking) =>
          booking._id === id ? { ...booking, status: data.status } : booking,
        ),
      );

      toast.success(`Booking marked as ${status}`);

      await load("bookings", bookingPagination.page);
    } catch (err) {
      console.error(err.response?.data || err);

      toast.error(err.response?.data?.message || "Failed to update booking.");

      if (err.response?.status === 409) {
        await load("bookings", bookingPagination.page);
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
    });
    setMenuModal(true);
  }
  function openEditMenu(menu) {
    setEditMenu(menu);
    setMenuForm({
      title: menu.title,
      category: menu.category,
      price: menu.price,
      description: menu.description,
      image: menu.image || "",
    });
    setMenuModal(true);
  }
  async function saveMenu() {
    if (!menuForm.title || !menuForm.price) {
      toast.error("Title and price are required.");
      return;
    }
    try {
      if (editMenu) {
        await api.put(`/menus/${editMenu._id}`, menuForm);
        toast.success("Menu item updated!");
      } else {
        await api.post("/menus", menuForm);
        toast.success("Menu item added!");
      }
      setMenuModal(false);
      load("menus");
    } catch {
      toast.error("Failed to save menu item.");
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
        accent: "bg-amber-500",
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
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((s) => (
            <StatCard key={s.title} {...s} />
          ))}
        </div>

        {/* Quick tips */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <p className="font-semibold text-amber-800 mb-3">
            📋 Admin Quick Guide
          </p>
          <ul className="text-sm text-amber-700 space-y-1.5">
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
            className="flex items-center gap-1.5 text-sm text-amber-600 hover:text-amber-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        }
      >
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
              <td className="py-3 px-3 font-medium text-gray-800">
                {b.fullName}
              </td>
              <td className="py-3 px-3 text-gray-600">{b.eventType}</td>
              <td className="py-3 px-3 text-gray-600 whitespace-nowrap">
                {new Date(b.eventDate).toLocaleDateString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </td>
              <td className="py-3 px-3 text-gray-600">{b.guests}</td>
              <td className="py-3 px-3 font-semibold text-amber-700">
                ₹{b.totalPrice || b.guests * 500}
              </td>
              <td className="py-3 px-3">
                <Badge label={b.status} color={statusColor(b.status)} />
              </td>
              <td className="py-3 px-3">
                <div className="flex gap-1 flex-wrap">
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
                        <span className="text-xs text-gray-500">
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
                      onClick={() => updateBookingStatus(b._id, "cancelled")}
                      disabled={loading || updatingBooking !== null}
                      className="text-xs px-2.5 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {updatingBooking?.id === b._id &&
                      updatingBooking?.status === "cancelled"
                        ? "Cancelling..."
                        : "Cancel"}
                    </button>
                  )}

                  {(b.status === "completed" || b.status === "cancelled") && (
                    <span className="text-xs text-gray-400">—</span>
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
          <p className="text-center text-gray-400 py-6 text-sm">Loading...</p>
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
            className="flex items-center gap-2 bg-amber-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-amber-700 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" /> Add Dish
          </button>
        }
      >
        {loading ? (
          <p className="text-center text-gray-400 py-10 text-sm">Loading...</p>
        ) : menus.length === 0 ? (
          <p className="text-center text-gray-400 py-10 text-sm">
            No menu items yet. Add your first dish!
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="font-semibold text-lg text-gray-800 leading-snug">
                      {m.title}
                    </h3>
                    <span className="font-bold text-amber-700 whitespace-nowrap">
                      ₹{m.price}
                    </span>
                  </div>
                  <p className="text-xs text-amber-600 font-medium mb-1">
                    {m.category}
                  </p>
                  <div className="mb-2">
                    <Badge
                      label={m.isAvailable ? "Active" : "Inactive"}
                      color={m.isAvailable ? "green" : "gray"}
                    />
                  </div>
                  {m.description && (
                    <p className="text-gray-600 text-sm line-clamp-2">
                      {m.description}
                    </p>
                  )}
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => openEditMenu(m)}
                      disabled={loading || updatingMenu !== null}
                      className="flex-1 flex items-center justify-center gap-1.5 text-sm py-2 rounded-lg border border-amber-300 text-amber-700 hover:bg-amber-50 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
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
            onClose={() => setMenuModal(false)}
          >
            <div className="space-y-4">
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
                  className="w-full border border-gray-300 px-3 py-2.5 rounded-lg text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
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
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setMenuModal(false)}
                  className="flex-1 py-2.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={saveMenu}
                  className="flex-1 py-2.5 rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition text-sm font-semibold"
                >
                  {editMenu ? "Save Changes" : "Add Dish"}
                </button>
              </div>
            </div>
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
            className="flex items-center gap-1.5 text-sm text-amber-600 hover:text-amber-800 transition"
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
              <td className="py-3 px-3 font-medium text-gray-800">{u.name}</td>
              <td className="py-3 px-3 text-gray-500">{u.email}</td>
              <td className="py-3 px-3">
                <Badge
                  label={u.role || "user"}
                  color={u.role === "admin" ? "amber" : "gray"}
                />
              </td>
              <td className="py-3 px-3 text-gray-400 text-xs">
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
          <p className="text-center text-gray-400 py-6 text-sm">Loading...</p>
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
    <div
      className="flex min-h-screen bg-gray-50"
      style={{ fontFamily: "'Poppins', sans-serif" }}
    >
      {/* ── SIDEBAR ── */}
      <aside className="w-60 bg-white border-r border-gray-100 flex flex-col shadow-sm shrink-0">
        {/* Logo */}
        <div className="px-6 py-5 border-b border-gray-100">
          <p className="text-xl font-bold text-amber-600">CaterEase</p>
          <p className="text-xs text-gray-400 mt-0.5">Admin Panel</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActive(id)}
              disabled={updatingBooking !== null || updatingMenu !== null}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                active === id
                  ? "bg-amber-600 text-white shadow-sm"
                  : "text-gray-600 hover:bg-amber-50 hover:text-amber-700"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-3 py-4 border-t border-gray-100">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="bg-white border-b border-gray-100 px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-800 capitalize">
              {NAV.find((n) => n.id === active)?.label}
            </h1>
            <p className="text-xs text-gray-400">
              Manage your catering business
            </p>
          </div>
          <div className="text-sm bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full font-medium text-amber-800">
            👑 Admin
          </div>
        </header>

        {/* Panel */}
        <main className="flex-1 overflow-y-auto p-8">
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
