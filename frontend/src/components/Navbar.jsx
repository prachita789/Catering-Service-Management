import React, { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);

  const { user, logout, isAdmin, loading } = useAuth();

  const handleLogout = () => {
    setIsOpen(false);
    logout({ redirectToLogin: true });
  };

  const publicLinks = [
    { name: "Home", path: "/" },
    { name: "Menu", path: "/menus" },
  ];

  const customerLinks = [
    { name: "Booking", path: "/booking" },
    { name: "My Bookings", path: "/my-bookings" },
  ];

  const adminLinks = [{ name: "Admin Dashboard", path: "/admin" }];

  // Admin sees only public + admin links (not customer links)
  const navLinks = !user
    ? [...publicLinks, { name: "Booking", path: "/booking" }]
    : isAdmin
      ? [...publicLinks, ...adminLinks]
      : user.role === "customer"
        ? [...publicLinks, ...customerLinks]
        : publicLinks;
  if (loading) {
    return (
      <nav
        className="bg-canvas border-b border-outline sticky top-0 w-full z-50"
        aria-busy="true"
      >
        <div className="page-container h-16 flex items-center">
          <span className="font-heading text-3xl font-bold text-primary tracking-tight">
            CaterEase
          </span>
        </div>
      </nav>
    );
  }
  return (
    <nav className="bg-canvas border-b border-outline sticky top-0 w-full z-50">
      <div className="page-container">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link
            to="/"
            className="font-heading text-3xl font-bold text-primary tracking-tight"
            onClick={() => setIsOpen(false)}
          >
            CaterEase
          </Link>

          {/* Desktop nav */}
          <div className="hidden lg:flex items-center gap-5 text-sm">
            {navLinks.map((link) => (
              <NavLink
                key={link.name}
                to={link.path}
                end={link.path === "/"}
                className={({ isActive }) =>
                  `relative py-2 font-medium transition-colors ${
                    isActive
                      ? "text-primary border-b-2 border-primary"
                      : "text-ink hover:text-primary border-b-2 border-transparent"
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}

            {user ? (
              <div className="flex items-center gap-3">
                {/* Avatar → Profile page */}
                <Link
                  to="/profile"
                  className="flex items-center gap-2 text-ink hover:text-primary transition cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm font-bold shrink-0">
                    {user?.name?.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-medium">
                    Hi, {user?.name?.split(" ")[0] || "User"}
                  </span>
                </Link>

                <button onClick={handleLogout} className="btn btn-outline">
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-ink hover:text-primary transition cursor-pointer"
                >
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-label={
                isOpen ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
              className="inline-flex items-center justify-center min-w-11 min-h-11 rounded-lg text-ink hover:bg-primary-light hover:text-primary"
            >
              {isOpen ? (
                <XMarkIcon className="h-6 w-6" />
              ) : (
                <Bars3Icon className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isOpen && (
        <div
          id="mobile-navigation"
          className="lg:hidden bg-canvas border-t border-outline shadow-sm max-h-[calc(100dvh-4rem)] overflow-y-auto"
        >
          <div className="page-container py-4 space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                onClick={() => setIsOpen(false)}
                className="flex items-center min-h-11 px-3 rounded-lg text-ink hover:bg-primary-light hover:text-primary"
              >
                {link.name}
              </Link>
            ))}

            <hr className="border-outline" />

            {user ? (
              <>
                {/* Profile link in mobile */}
                <Link
                  to="/profile"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2 text-ink hover:text-primary py-1 cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold">
                    {user?.name?.charAt(0).toUpperCase()}
                  </div>
                  <span>Hi, {user?.name?.split(" ")[0]}</span>
                </Link>

                <button
                  onClick={() => {
                    setIsOpen(false);
                    handleLogout();
                  }}
                  className="btn btn-outline w-full"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="block text-ink hover:text-primary cursor-pointer"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setIsOpen(false)}
                  className="btn btn-primary w-full"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
