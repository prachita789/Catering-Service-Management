import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import api from "../api/axios";
import toast from "react-hot-toast";

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  // Prevent duplicate registration submissions
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLock = useRef(false);
  const navigate = useNavigate();

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    // Prevent duplicate requests
    if (submitLock.current) return;

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match!");
      return;
    }
    if ([...form.password].length < 15) {
      toast.error("Password must contain at least 15 characters.");
      return;
    }

    if (new TextEncoder().encode(form.password).length > 72) {
      toast.error("Password cannot exceed 72 UTF-8 bytes.");
      return;
    }

    submitLock.current = true;
    setIsSubmitting(true);

    try {
      await api.post("/users/register", {
        name: form.name,
        email: form.email,
        password: form.password,
      });

      toast.success("Account created successfully!");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          "Registration failed. Please try again.",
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
        <Link to="/" className="font-heading text-4xl font-bold text-primary">
          CaterEase
        </Link>

        <p className="mt-2 text-sm text-muted">Celebrations made delicious.</p>
      </div>

      {/* Registration card */}
      <div className="surface-card p-6 sm:p-8">
        <div className="mb-6">
          <h1 className="font-heading text-3xl font-semibold text-ink">
            Create an account
          </h1>

          <p className="text-sm text-muted mt-2">
            Your next memorable celebration starts here.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 auth-stagger">
          {/* Full name */}
          <div>
            <label htmlFor="name" className="form-label">
              Full name
            </label>

            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={onChange}
              disabled={isSubmitting}
              placeholder="Your full name"
              required
              className="form-input"
            />
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="form-label">
              Email address
            </label>

            <input
              id="email"
              name="email"
              type="email"
              disabled={isSubmitting}
              autoComplete="email"
              value={form.email}
              onChange={onChange}
              placeholder="you@example.com"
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
                autoComplete="new-password"
                value={form.password}
                disabled={isSubmitting}
                onChange={onChange}
                placeholder="Create a password"
                required
                className="form-input pr-12"
              />

              <button
                type="button"
                onClick={() => setShowPwd((prev) => !prev)}
                aria-label={showPwd ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-3 flex items-center text-muted hover:text-primary"
              >
                {showPwd ? (
                  <EyeSlashIcon className="w-5 h-5" />
                ) : (
                  <EyeIcon className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>

          {/* Confirm password */}
          <div>
            <label htmlFor="confirmPassword" className="form-label">
              Confirm password
            </label>

            <div className="relative">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPwd ? "text" : "password"}
                autoComplete="new-password"
                disabled={isSubmitting}
                value={form.confirmPassword}
                onChange={onChange}
                placeholder="Re-enter your password"
                required
                className="form-input pr-12"
              />

              <button
                type="button"
                onClick={() => setShowConfirmPwd((prev) => !prev)}
                aria-label={
                  showConfirmPwd
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                className="absolute inset-y-0 right-3 flex items-center text-muted hover:text-primary"
              >
                {showConfirmPwd ? (
                  <EyeSlashIcon className="w-5 h-5" />
                ) : (
                  <EyeIcon className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary auth-submit w-full mt-2"
          >
            {isSubmitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        {/* Login link */}
        <div className="mt-6 pt-5 border-t border-outline text-center text-sm text-muted">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-primary hover:underline"
          >
            Log in
          </Link>
        </div>
      </div>

      <p className="text-center text-xs text-muted mt-5">
        © {new Date().getFullYear()} CaterEase. All rights reserved.
      </p>
    </div>
  );
}
