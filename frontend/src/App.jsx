import React, { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Building2,
  ClipboardList,
  CreditCard,
  LogOut,
  Menu,
  Shield,
  Stethoscope,
  Users,
  User,
  X,
  Bell,
  ScanLine,
  Clock3,
  Landmark,
  ListTodo,
  QrCode,
  MessageSquare,
} from "lucide-react";
import "./App.css";
import { useAuth } from "./contexts/AuthContext";

import Landing from "./pages/Landing";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import Dashboard from "./pages/Dashboard";
import Branches from "./pages/Branches";
import Services from "./pages/Services";
import Counters from "./pages/Counters";
import Appointments from "./pages/Appointments";
import Tokens from "./pages/Tokens";
import Notifications from "./pages/Notifications";
import VisitHistory from "./pages/VisitHistory";
import UsersPage from "./pages/Users";
import StaffPage from "./pages/Staff";
import QRPoster from "./pages/QRPoster";
import Profile from "./pages/Profile";
import Feedback from "./pages/Feedback";

// Redirects to /login if not authenticated
const ProtectedRoute = ({ children }) => {
  const { isAuth, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen grid place-items-center text-sm text-zinc-600">
        Loading...
      </div>
    );
  return isAuth ? children : <Navigate to="/login" replace />;
};

// Redirects authenticated users away from public pages (login, register)
const PublicRoute = ({ children }) => {
  const { isAuth, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen grid place-items-center text-sm text-zinc-600">
        Loading...
      </div>
    );
  return isAuth ? <Navigate to="/dashboard" replace /> : children;
};

// Redirects non-admins to /dashboard — use for admin-only pages
const AdminRoute = ({ children }) => {
  const { isAuth, role, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen grid place-items-center text-sm text-zinc-600">
        Loading...
      </div>
    );
  if (!isAuth) return <Navigate to="/login" replace />;
  if (role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
};

// Redirects non-staff/non-admins to /dashboard — use for management pages
const ManagerRoute = ({ children }) => {
  const { isAuth, role, loading } = useAuth();
  if (loading)
    return (
      <div className="min-h-screen grid place-items-center text-sm text-zinc-600">
        Loading...
      </div>
    );
  if (!isAuth) return <Navigate to="/login" replace />;
  if (role !== "admin" && role !== "staff") return <Navigate to="/dashboard" replace />;
  return children;
};

const formatRole = (role) =>
  role ? role.charAt(0).toUpperCase() + role.slice(1) : "";

const Layout = ({ children }) => {
  const { role, user, logout } = useAuth();
  const location = useLocation();
  const pathname = location.pathname;
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: BarChart3 },
    // Admin-only pages
    { name: "Branches", href: "/branches", icon: Building2, roles: ["admin"] },
    { name: "Services", href: "/services", icon: Landmark, roles: ["admin"] },
    { name: "Counters", href: "/counters", icon: ScanLine, roles: ["admin", "staff"] },
    // Shared pages
    { name: role === "admin" || role === "staff" ? "Appointments" : "My Bookings", href: "/appointments", icon: Clock3 },
    { name: "Tokens", href: "/tokens", icon: ListTodo, roles: ["admin", "staff"] },
    { name: "Notifications", href: "/notifications", icon: Bell, roles: ["user"] },
    { name: "My Profile", href: "/profile", icon: User, roles: ["user"] },
    { name: "Visit History", href: "/visit-history", icon: Activity },
    { name: "Feedback", href: "/feedback", icon: MessageSquare, roles: ["admin", "user"] },
    // Admin-only management
    { name: "Team", href: "/staff", icon: Stethoscope, roles: ["admin"] },
    { name: "Users Record", href: "/users", icon: Shield, roles: ["admin"] },
  ];

  const sidebar = navItems.filter(
    (item) => !item.roles || item.roles.includes(role),
  );  useEffect(() => setSidebarOpen(false), [pathname]);

  const isActive = (href) => pathname === href;
  const linkClass = (href) =>
    isActive(href)
      ? "nm-nav-item-active mb-2"
      : "nm-nav-item mb-2";

  const SidebarNav = () => (
    <nav className="flex flex-col gap-1" aria-label="Primary navigation">
      {sidebar.map((item) => {
        const Icon = item.icon;
        return (
          <Link key={item.name} to={item.href} className={linkClass(item.href)}>
            <span className="flex items-center gap-3">
              <Icon
                className={`h-[18px] w-[18px] ${isActive(item.href) ? "text-white" : "text-[var(--nm-text-muted)]"}`}
              />
              <span>{item.name}</span>
            </span>
            <span
              className={`h-2.5 w-2.5 rounded-full ${isActive(item.href) ? "bg-white nm-pulse" : "bg-transparent"}`}
            />
          </Link>
        );
      })}
    </nav>
  );

  const SidebarFooter = () => (
    <div className="border-t border-[rgba(163,177,198,0.4)] pt-5">
      <div className="flex items-center gap-3">
        <Link to="/profile" className="nm-circle-inset h-12 w-12 text-[var(--nm-text)] overflow-hidden p-[2px] block group hover:text-[var(--nm-accent)] transition-colors">
          {user?.avatar ? (
            <img src={user.avatar} alt="Avatar" className="w-full h-full rounded-full object-cover" />
          ) : (
            <Users className="h-5 w-5 mx-auto mt-3" />
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <Link to="/profile" className="truncate text-lg font-black text-[var(--nm-text)] drop-shadow-sm hover:text-[var(--nm-accent)] transition-colors block">
            {user?.name || "User"}
          </Link>
          <p className="truncate text-xs text-[var(--nm-text-muted)] font-medium">
            {formatRole(role) || "Member"}
          </p>
        </div>
        <button
          onClick={logout}
          title="Logout"
          aria-label="Logout"
          className="nm-btn-secondary h-10 w-10 !p-0 rounded-full flex items-center justify-center hover:text-[var(--nm-danger)]"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--nm-bg)] text-[var(--nm-text)]">
      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[var(--nm-bg)] border-b border-[rgba(163,177,198,0.4)] px-4 py-4 md:hidden">
        <div className="flex items-center gap-3">
          <div className="nm-circle h-10 w-10 text-[var(--nm-accent-dark)]">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[15px] font-bold text-[var(--nm-text)]">
              QueueFlow
            </p>
            <p className="text-xs text-[var(--nm-text-muted)]">
              {role === "admin" ? "Operations" : "My portal"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {role === "admin" && (
            <Link to="/qr-poster" className="nm-btn-secondary h-10 w-10 !p-0 rounded-full flex items-center justify-center text-[var(--nm-text)]" title="QR Poster">
              <QrCode className="h-4 w-4" />
            </Link>
          )}
          {(role === "admin" || role === "staff") && (
            <>
              <Link to="/notifications" className="nm-btn-secondary h-10 w-10 !p-0 rounded-full flex items-center justify-center text-[var(--nm-text)]" title="Notifications">
                <Bell className="h-4 w-4" />
              </Link>
              <Link to="/profile" className="nm-btn-secondary h-10 w-10 !p-0 rounded-full flex items-center justify-center text-[var(--nm-text)]" title="My Profile">
                <User className="h-4 w-4" />
              </Link>
            </>
          )}
          <button
            onClick={() => setSidebarOpen(true)}
            className="nm-btn-secondary h-10 w-10 !p-0 rounded-full flex items-center justify-center ml-1"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </header>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/35 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-[320px] flex-col bg-[var(--nm-surface)] shadow-[5px_0_15px_var(--nm-shadow-dark)] px-5 py-5 transition-transform duration-300 md:hidden ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="mb-8 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="nm-circle h-11 w-11 text-[var(--nm-accent-dark)]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-[var(--nm-text)]">
                  QueueFlow
                </p>
                <p className="text-xs text-[var(--nm-text-muted)]">
                  {role === "admin" ? "Admin panel" : "My account"}
                </p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="nm-btn-secondary h-10 w-10 !p-0 rounded-full flex items-center justify-center"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <SidebarNav />
          </div>
        </div>
        <SidebarFooter />
      </aside>

      <div className="mx-auto grid md:grid-cols-[300px_minmax(0,1fr)] min-h-screen">
        <aside className="hidden md:block">
          <div className="sticky top-0 flex h-screen flex-col justify-between border-r border-[rgba(163,177,198,0.4)] bg-[var(--nm-surface)]">
            <div className="flex min-h-0 flex-1 flex-col px-6 py-8">
              <div className="mb-10 flex items-center gap-4">
                <div className="nm-circle h-14 w-14 text-[var(--nm-accent-dark)]">
                  <Building2 className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-base font-bold tracking-[0.01em] text-[var(--nm-text)]">
                    QueueFlow
                  </p>
                  <p className="text-xs text-[var(--nm-text-muted)] font-medium">
                    {role === "admin" ? "Admin & operations" : "My queue portal"}
                  </p>
                </div>
              </div>
              <div className="mb-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
                  Navigation
                </p>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                <SidebarNav />
              </div>
            </div>
            <div className="px-6 pb-8">
              <SidebarFooter />
            </div>
          </div>
        </aside>
        
        <div className="min-w-0 bg-[var(--nm-bg)] flex flex-col h-screen overflow-y-auto">
          {/* Desktop Top Header - Only for Admin/Staff */}
          {(role === "admin" || role === "staff") && (
            <header className="hidden md:flex sticky top-0 z-30 items-center justify-end bg-[var(--nm-bg)] border-b border-[rgba(163,177,198,0.4)] px-8 py-4 gap-4 shadow-[0_4px_10px_rgba(163,177,198,0.1)]">
              <div className="flex items-center gap-4">
                {role === "admin" && (
                  <Link to="/qr-poster" className="nm-btn-secondary h-12 w-12 !p-0 rounded-full flex items-center justify-center text-[var(--nm-text)] hover:text-[var(--nm-accent)] transition-colors" title="QR Poster">
                    <QrCode className="h-5 w-5" />
                  </Link>
                )}
                <Link to="/notifications" className="nm-btn-secondary h-12 w-12 !p-0 rounded-full flex items-center justify-center text-[var(--nm-text)] hover:text-[var(--nm-accent)] transition-colors relative" title="Notifications">
                  <Bell className="h-5 w-5" />
                  {/* Notice: You can add an unread badge here if you fetch it globally */}
                </Link>
                <Link to="/profile" className="flex items-center gap-3 nm-btn-secondary !h-12 !py-0 !pl-1.5 !pr-5 rounded-full hover:text-[var(--nm-accent)] transition-colors group" title="My Profile">
                  <div className="h-9 w-9 nm-inset rounded-full overflow-hidden p-[2px] flex items-center justify-center text-[var(--nm-text)] group-hover:text-[var(--nm-accent)]">
                    {user?.avatar ? (
                      <img src={user.avatar} alt="Avatar" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      <User className="h-4 w-4" />
                    )}
                  </div>
                  <span className="font-bold text-sm">My Profile</span>
                </Link>
              </div>
            </header>
          )}

          <main className="px-4 py-6 md:px-8 md:py-8 flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route
        path="/"
        element={
          <PublicRoute>
            <Landing />
          </PublicRoute>
        }
      />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      {/* Shared protected pages (admin + user) */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Layout>
              <Profile />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Layout>
              <Dashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/appointments"
        element={
          <ProtectedRoute>
            <Layout>
              <Appointments />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tokens"
        element={
          <ProtectedRoute>
            <Layout>
              <Tokens />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <Layout>
              <Notifications />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/visit-history"
        element={
          <ProtectedRoute>
            <Layout>
              <VisitHistory />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/feedback"
        element={
          <ProtectedRoute>
            <Layout>
              <Feedback />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Admin-only pages — non-admins get redirected to /dashboard */}
      <Route
        path="/branches"
        element={
          <AdminRoute>
            <Layout>
              <Branches />
            </Layout>
          </AdminRoute>
        }
      />
      <Route
        path="/services"
        element={
          <AdminRoute>
            <Layout>
              <Services />
            </Layout>
          </AdminRoute>
        }
      />
      <Route
        path="/counters"
        element={
          <ManagerRoute>
            <Layout>
              <Counters />
            </Layout>
          </ManagerRoute>
        }
      />
      <Route
        path="/staff"
        element={
          <AdminRoute>
            <Layout>
              <StaffPage />
            </Layout>
          </AdminRoute>
        }
      />
      <Route
        path="/users"
        element={
          <AdminRoute>
            <Layout>
              <UsersPage />
            </Layout>
          </AdminRoute>
        }
      />

      <Route
        path="/qr-poster"
        element={
          <AdminRoute>
            <Layout>
              <QRPoster />
            </Layout>
          </AdminRoute>
        }
      />

      {/* Catch-all */}
      <Route
        path="*"
        element={
          <ProtectedRoute>
            <Navigate to="/dashboard" replace />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}