import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import api from "../api/axios";
import loginBg from "../assets/bg-login.avif";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  // Form state to store email, password and remember checkbox value
  const [form, setForm] = useState({
    email: "",
    password: "",
    remember: false,
  });

  // State to toggle password visibility
  const [showPwd, setShowPwd] = useState(false);

  // Submission protection
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLock = useRef(false);

  // Access login function from AuthContext
  const { login } = useAuth();

  // Handle input change for form fields
  const onChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prevState) => ({
      ...prevState,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    // Prevent duplicate login requests
    if (submitLock.current) return;

    submitLock.current = true;
    setIsSubmitting(true);

    try {
      const response = await api.post("/users/login", {
        email: form.email,
        password: form.password,
      });

      login(response.data, form.remember);

      toast.success("Login successful");
    } catch (error) {
      // Clear incorrect password
      if (error.response?.status === 401) {
        setForm((prevState) => ({
          ...prevState,
          password: "",
        }));

        setShowPwd(false);
      }

      toast.error(
        error?.response?.data?.message || "Login failed. Please try again.",
      );
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2 bg-gray-50">
      {/* Left side background section */}
      <aside
        className="hidden lg:flex items-center justify-center bg-cover bg-center relative"
        style={{ backgroundImage: `url(${loginBg})` }}
      >
        <div className="absolute inset-0 bg-black/60"></div>

        <div className="relative z-10 text-center px-10 text-white">
          <h1 className="text-5xl font-extrabold mb-4">Welcome Back</h1>

          <p className="text-lg">Log in to manage your catering bookings</p>
        </div>
      </aside>

      {/* Right side login form */}
      <main className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="bg-white/70 backdrop-blur-xl border rounded-3xl shadow p-10">
            <h2 className="text-2xl font-semibold text-gray-800 text-center mb-8">
              Login
            </h2>

            <form onSubmit={onSubmit} className="space-y-6">
              {/* Email field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>

                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={onChange}
                  disabled={isSubmitting}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                />
              </div>

              {/* Password field */}
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>

                <div className="relative">
                  <input
                    name="password"
                    type={showPwd ? "text" : "password"}
                    value={form.password}
                    onChange={onChange}
                    required
                    disabled={isSubmitting}
                    className="w-full px-4 py-3 pr-10 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  />

                  {/* Toggle password visibility */}
                  <button
                    type="button"
                    onClick={() => setShowPwd(!showPwd)}
                    disabled={isSubmitting}
                    className="absolute inset-y-0 right-3 flex items-center"
                  >
                    {showPwd ? (
                      <EyeSlashIcon className="w-5 h-5" />
                    ) : (
                      <EyeIcon className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember me checkbox */}
              <div className="flex items-center justify-between text-sm">
                <label className="inline-flex items-center gap-2">
                  <input
                    name="remember"
                    type="checkbox"
                    checked={form.remember}
                    onChange={onChange}
                    disabled={isSubmitting}
                    className="h-4 w-4"
                  />
                  <span>Remember me</span>
                </label>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-amber-600 text-white font-semibold hover:bg-amber-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Logging in..." : "Login"}
              </button>
            </form>

            {/* Register link */}
            <div className="mt-8 text-center text-sm text-gray-700">
              Do not have an account?
              <Link
                to="/register"
                className="text-amber-600 ml-1 hover:underline"
              >
                Create account
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
