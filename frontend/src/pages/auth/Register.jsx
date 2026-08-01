import React, { useState } from "react";
import { Building2, Eye, EyeOff, Info, Lock, Mail, User, Shield, Clock, CalendarCheck, History } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import useInput from "../../hooks/useInput";

const Register = () => {
  const navigate = useNavigate();
  const { verify } = useAuth();

  const name = useInput("");
  const email = useInput("");
  const password = useInput("");
  const confirmPassword = useInput("");
  const [role, setRole] = useState("user");

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!name.value || name.value.trim().length < 2) {
      nextErrors.name = "Name must be at least 2 characters.";
    }

    if (!email.value || !emailRegex.test(email.value)) {
      nextErrors.email = "Please enter a valid email.";
    }

    if (!password.value || password.value.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    } else {
      if (!/[A-Z]/.test(password.value)) {
        nextErrors.password = "Password must include an uppercase letter.";
      } else if (!/[a-z]/.test(password.value)) {
        nextErrors.password = "Password must include a lowercase letter.";
      } else if (!/[0-9]/.test(password.value)) {
        nextErrors.password = "Password must include a digit.";
      } else if (!/[!@#$%^&*(),.?":{}|<>]/.test(password.value)) {
        nextErrors.password = "Password must include a special character.";
      }
    }

    if (!confirmPassword.value) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (password.value !== confirmPassword.value) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    try {
      setSubmitting(true);

      const response = await api.post("/auth/register", {
        name: name.value.trim(),
        email: email.value.trim(),
        password: password.value,
        role,
      });

      if (response?.data?.success) {
        toast.success(response.data.message || "Account created successfully.");
        await verify();
        navigate("/dashboard");
      }
    } catch (err) {
      const message = err?.response?.data?.message || "Registration failed.";
      setErrors((prev) => ({ ...prev, server: message }));
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="min-h-screen bg-[var(--nm-bg)] text-[var(--nm-text)]">
        <div className="mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-[1.1fr_600px]">
          {/* Left Panel */}
          <div className="hidden border-r border-[rgba(163,177,198,0.3)] bg-[var(--nm-surface)] lg:flex lg:flex-col lg:justify-between lg:p-12">
            <div className="flex items-center gap-3">
              <div className="nm-circle h-14 w-14 text-[var(--nm-accent-dark)]">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-bold text-[var(--nm-text)]">QueueFlow</p>
                <p className="text-sm text-[var(--nm-text-muted)]">Create your account</p>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-center max-w-xl">
              <div>
                <span className="nm-badge nm-badge-accent uppercase tracking-widest text-[10px]">
                  Register
                </span>
                <h1 className="mt-5 text-[54px] font-extrabold uppercase leading-[0.95] tracking-tight nm-text-accent">
                  Skip the queue. Book your spot.
                </h1>
                <p className="mt-6 max-w-md text-base text-[var(--nm-text-muted)] font-medium">
                  Create your account to book appointments, get queue tokens, and track your visit history.
                </p>

                <div className="mt-12 space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--nm-accent)]/10 text-[var(--nm-accent-dark)] shadow-[inset_2px_2px_4px_rgba(255,255,255,0.7),inset_-2px_-2px_4px_rgba(0,0,0,0.05)]">
                      <Clock className="h-5 w-5" />
                    </div>
                    <div className="pt-1">
                      <h3 className="text-[15px] font-bold text-[var(--nm-text)]">Live Tracking</h3>
                      <p className="text-sm text-[var(--nm-text-muted)] mt-0.5 leading-relaxed">Monitor your queue token status in real-time from anywhere.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--nm-accent)]/10 text-[var(--nm-accent-dark)] shadow-[inset_2px_2px_4px_rgba(255,255,255,0.7),inset_-2px_-2px_4px_rgba(0,0,0,0.05)]">
                      <CalendarCheck className="h-5 w-5" />
                    </div>
                    <div className="pt-1">
                      <h3 className="text-[15px] font-bold text-[var(--nm-text)]">Easy Booking</h3>
                      <p className="text-sm text-[var(--nm-text-muted)] mt-0.5 leading-relaxed">Schedule appointments ahead of time with just a few clicks.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--nm-accent)]/10 text-[var(--nm-accent-dark)] shadow-[inset_2px_2px_4px_rgba(255,255,255,0.7),inset_-2px_-2px_4px_rgba(0,0,0,0.05)]">
                      <History className="h-5 w-5" />
                    </div>
                    <div className="pt-1">
                      <h3 className="text-[15px] font-bold text-[var(--nm-text)]">Visit History</h3>
                      <p className="text-sm text-[var(--nm-text-muted)] mt-0.5 leading-relaxed">Keep a complete and organized record of your past visits.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-sm font-semibold text-[var(--nm-text-muted)] nm-pulse">
              Faster access. Clear updates. Better service flow.
            </p>
          </div>

          {/* Right Panel */}
          <div className="flex items-center justify-center px-4 py-10 sm:px-6 lg:px-10">
            <div className="w-full max-w-md nm-card">
              <div className="mb-8 lg:hidden">
                <div className="flex items-center gap-3">
                  <div className="nm-circle h-12 w-12 text-[var(--nm-accent-dark)]">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[15px] font-bold text-[var(--nm-text)]">
                      QueueFlow
                    </p>
                    <p className="text-sm text-[var(--nm-text-muted)]">Create your account</p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
                  New account
                </p>
                <h2 className="mt-2 text-[32px] font-bold leading-none text-[var(--nm-text)]">
                  Create Account
                </h2>
                <p className="mt-3 text-sm text-[var(--nm-text-muted)]">
                  Sign up to book appointments, get tokens, and track your visits.
                </p>
              </div>

              <form onSubmit={handleRegister} className="mt-8 space-y-5">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)] pl-2">
                    Account Role
                  </label>
                  <div className="relative">
                    <Shield className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--nm-text-muted)]" />
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="nm-input !pl-11 font-medium cursor-pointer"
                    >
                      <option value="user">User</option>
                      <option value="staff">Staff Member</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)] pl-2">
                    Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--nm-text-muted)]" />
                    <input
                      type="text"
                      placeholder="John Doe"
                      className="nm-input !pl-11"
                      {...name.bind}
                    />
                  </div>
                  {errors.name ? (
                    <p className="text-xs font-medium text-[var(--nm-danger)] pl-2">
                      {errors.name}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)] pl-2">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--nm-text-muted)]" />
                    <input
                      type="email"
                      placeholder="you@example.com"
                      className="nm-input !pl-11"
                      {...email.bind}
                    />
                  </div>
                  {errors.email ? (
                    <p className="text-xs font-medium text-[var(--nm-danger)] pl-2">
                      {errors.email}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)] pl-2">
                    Password
                  </label>

                  <div className="nm-inset-sm p-4 rounded-[var(--nm-radius)]">
                    <div className="flex items-start gap-3">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nm-accent-dark)]" />
                      <p className="text-xs leading-5 text-[var(--nm-text-muted)]">
                        Use at least 6 characters with 1 uppercase, 1 lowercase, 1 number, and 1 special character.
                      </p>
                    </div>
                  </div>

                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--nm-text-muted)]" />
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      className="nm-input !pl-11 !pr-12"
                      {...password.bind}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full nm-btn-secondary !p-0"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {errors.password ? (
                    <p className="text-xs font-medium text-[var(--nm-danger)] pl-2">
                      {errors.password}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)] pl-2">
                    Confirm password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--nm-text-muted)]" />
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Re-enter password"
                      className="nm-input !pl-11 !pr-12"
                      {...confirmPassword.bind}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full nm-btn-secondary !p-0"
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {errors.confirmPassword ? (
                    <p className="text-xs font-medium text-[var(--nm-danger)] pl-2">
                      {errors.confirmPassword}
                    </p>
                  ) : null}
                </div>

                {errors.server ? (
                  <p className="text-xs font-medium text-[var(--nm-danger)] pl-2">
                    {errors.server}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={submitting}
                  className="nm-btn-primary w-full h-12 mt-2"
                >
                  {submitting ? "Creating..." : "Create Account"}
                </button>

                <p className="text-center text-sm text-[var(--nm-text-muted)] mt-4">
                  Already have an account?{" "}
                  <Link
                    to="/login"
                    className="font-bold text-[var(--nm-accent-dark)] hover:underline underline-offset-4"
                  >
                    Sign in
                  </Link>
                </p>
              </form>
            </div>
          </div>
        </div>
      </section>

    </>
  );
};

export default Register;