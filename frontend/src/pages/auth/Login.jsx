import React, { useState } from "react";
import { Building2, Eye, EyeOff, Lock, Mail, Clock, CalendarCheck, History, Shield } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import useInput from "../../hooks/useInput";

const Login = () => {
  const navigate = useNavigate();
  const { verify } = useAuth();

  const email = useInput("");
  const password = useInput("");
  const [selectedRole, setSelectedRole] = useState("user");

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.value || !emailRegex.test(email.value)) {
      nextErrors.email = "Please enter a valid email.";
    }

    if (!password.value) {
      nextErrors.password = "Password is required.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    try {
      setSubmitting(true);

      const response = await api.post("/auth/login", {
        email: email.value.trim(),
        password: password.value,
      });

      if (response?.data?.success) {
        toast.success(response.data.message || "Logged in successfully.");
        await verify();
        navigate("/dashboard");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Login failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="min-h-screen bg-[var(--nm-bg)] text-[var(--nm-text)]">
        <div className="mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-[1.15fr_560px]">
          {/* Left Panel */}
          <div className="hidden border-r border-[rgba(163,177,198,0.3)] bg-[var(--nm-surface)] lg:flex lg:flex-col lg:justify-between lg:p-12">
            <div className="flex items-center gap-3">
              <div className="nm-circle h-14 w-14 text-[var(--nm-accent-dark)]">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-bold text-[var(--nm-text)]">QueueFlow</p>
                <p className="text-sm text-[var(--nm-text-muted)]">Queue access portal</p>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-center max-w-xl">
              <div>
                <span className="nm-badge nm-badge-accent uppercase tracking-widest text-[10px]">
                  Sign In
                </span>
                <h1 className="mt-5 text-[54px] font-extrabold uppercase leading-[0.95] tracking-tight nm-text-accent">
                  Access your queue updates in one place
                </h1>
                <p className="mt-6 max-w-md text-base text-[var(--nm-text-muted)] font-medium">
                  Track tokens, appointments, notifications, and visit history from one clean workspace.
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
              Fast access. Clear status. Better service flow.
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
                    <p className="text-sm text-[var(--nm-text-muted)]">Queue access portal</p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
                  Welcome back
                </p>
                <h2 className="mt-2 text-[32px] font-bold leading-none text-[var(--nm-text)]">
                  Sign In
                </h2>
                <p className="mt-3 text-sm text-[var(--nm-text-muted)]">
                  Enter your account details to continue.
                </p>
              </div>

              <form onSubmit={handleLogin} className="mt-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)] pl-2">
                    Sign In As (Role)
                  </label>
                  <div className="relative">
                    <Shield className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--nm-text-muted)]" />
                    <select
                      value={selectedRole}
                      onChange={(e) => {
                        const r = e.target.value;
                        setSelectedRole(r);
                        if (r === "admin") {
                          email.setValue("admin@qms.com");
                          password.setValue("admin@qms");
                        }
                      }}
                      className="nm-input !pl-11 font-medium cursor-pointer"
                    >
                      <option value="user">User</option>
                      <option value="staff">Staff Member</option>
                      <option value="admin">Administrator (admin@qms.com)</option>
                    </select>
                  </div>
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

                <button
                  type="submit"
                  disabled={submitting}
                  className="nm-btn-primary w-full h-12"
                >
                  {submitting ? "Signing in..." : "Sign In"}
                </button>

                <p className="mt-4 text-center text-sm text-[var(--nm-text-muted)]">
                  Don't have an account?{" "}
                  <Link
                    to="/register"
                    className="font-bold text-[var(--nm-accent-dark)] hover:underline underline-offset-2"
                  >
                    Create one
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

export default Login;