import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import api from "../api/axios";
import toast from "react-hot-toast";
import { useAuth } from "../context/useAuth";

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
  <div className="auth-form-card">

    {/* CaterEase branding */}
    <div className="text-center mb-7">
      <Link
        to="/"
        className="font-heading text-4xl font-bold text-primary"
      >
        CaterEase
      </Link>

      <p className="mt-2 text-sm text-muted">
        Celebrations made delicious.
      </p>
    </div>

    {/* Login card */}
    <div className="surface-card p-6 sm:p-8">

      <div className="mb-7">
        <h1 className="font-heading text-3xl font-semibold text-ink">
          Welcome back
        </h1>

        <p className="text-sm text-muted mt-2">
          Log in to manage your catering bookings.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="space-y-5 auth-stagger"
      >
        {/* Email */}
        <div>
          <label htmlFor="email" className="form-label">
            Email address
          </label>

          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={onChange}
            disabled={isSubmitting}
            required
            className="form-input"
          />
        </div>

        {/* Password */}
        <div>
          <label htmlFor="password" className="form-label">
            Password
          </label>

          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPwd ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={form.password}
              onChange={onChange}
              required
              disabled={isSubmitting}
              className="form-input pr-12"
            />

            <button
              type="button"
              onClick={() => setShowPwd((prev) => !prev)}
              disabled={isSubmitting}
              aria-label={
                showPwd ? "Hide password" : "Show password"
              }
              className="absolute inset-y-0 right-3 flex items-center text-muted hover:text-primary disabled:opacity-50"
            >
              {showPwd ? (
                <EyeSlashIcon className="w-5 h-5" />
              ) : (
                <EyeIcon className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Remember me */}
        <label className="inline-flex items-center gap-2 text-sm text-muted cursor-pointer">
          <input
            name="remember"
            type="checkbox"
            checked={form.remember}
            onChange={onChange}
            disabled={isSubmitting}
            className="h-4 w-4 accent-secondary"
          />

          Remember me
        </label>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-primary auth-submit w-full"
        >
          {isSubmitting ? "Logging in..." : "Log in"}
        </button>
      </form>

      {/* Register link */}
      <div className="mt-6 pt-5 border-t border-outline text-center text-sm text-muted">
        Don't have an account?{" "}

        <Link
          to="/register"
          className="font-semibold text-primary hover:underline"
        >
          Create account →
        </Link>
      </div>
    </div>

    <p className="text-center text-xs text-muted mt-5">
      © {new Date().getFullYear()} CaterEase.
      All rights reserved.
    </p>
  </div>
);
}