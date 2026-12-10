import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import Menu from "./pages/Menu";
import BookingForm from "./pages/BookingForm";
import MyBookings from "./pages/MyBookings";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/AdminDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";
import { MenuDraftProvider } from "./context/MenuDraftContext";

function Layout({ children }) {
  const location = useLocation();

  // Hide navbar and footer on authentication pages only
  const hideLayout =
    location.pathname.startsWith("/login") ||
    location.pathname.startsWith("/register") ||
    location.pathname.startsWith("/admin");

  // Hide footer on admin pages
  const hideFooter = hideLayout || location.pathname.startsWith("/admin");

  return (
    <>
      {!hideLayout && <Navbar />}
      <main className="min-h-screen">{children}</main>
      {!hideLayout && <Footer />}
    </>
  );
}

function App() {
  return (
    <Router>
      <Toaster
        position="top-right"
        toastOptions={{
          success: { style: { background: "#4CAF50", color: "#fff" } },
          error: { style: { background: "#f44336", color: "#fff" } },
        }}
      />
      <MenuDraftProvider>
        <Layout>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/menus" element={<Menu />} />
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <Login />
                </GuestRoute>
              }
            />

            <Route
              path="/register"
              element={
                <GuestRoute>
                  <Register />
                </GuestRoute>
              }
            />
            {/* Protected User Routes */}
            <Route
              path="/booking"
              element={
                <ProtectedRoute customerOnly>
                  <BookingForm />
                </ProtectedRoute>
              }
            />

            <Route
              path="/my-bookings"
              element={
                <ProtectedRoute customerOnly>
                  <MyBookings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders"
              element={<Navigate to="/my-bookings" replace />}
            />

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />

            {/* Admin Only Route */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute adminOnly>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
          </Routes>
        </Layout>
      </MenuDraftProvider>
    </Router>
  );
}

export default App;
