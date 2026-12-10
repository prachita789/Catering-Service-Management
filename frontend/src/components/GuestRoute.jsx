import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Wait for authentication state to load
  if (loading) {
    return null;
  }

  // Redirect authenticated users
  if (user) {
    // Administrators always go to the dashboard
    if (user.role === "admin") {
      return <Navigate to="/admin" replace />;
    }

    // Validate customer return destinations
    const allowedReturnPaths = [
      "/booking",
      "/my-bookings",
      "/profile",
    ];

    const requestedPath = location.state?.from;

    const redirectPath =
      user.role === "customer" &&
      allowedReturnPaths.includes(requestedPath)
        ? requestedPath
        : "/";

    return <Navigate to={redirectPath} replace />;
  }

  // Allow unauthenticated visitors
  return children;
}