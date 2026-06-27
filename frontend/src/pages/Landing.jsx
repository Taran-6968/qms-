import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  ScanLine,
  Activity,
  Bell,
  BarChart3,
  CheckCircle2,
  Menu,
  X,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Clock3,
  CalendarCheck,
  ListTodo,
  ChevronRight,
  Landmark,
  Hospital,
  BadgeCheck,
  Wallet,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

// ─── Data ────────────────────────────────────────────────────────────────────

const features = [
  {
    icon: <ListTodo className="h-5 w-5 text-white" />,
    title: "Token Issuance",
    desc: "Issue queue tokens in seconds. Each token gets a position, priority level, and is auto-assigned to an open counter.",
  },
  {
    icon: <ScanLine className="h-5 w-5 text-white" />,
    title: "Counter Management",
    desc: "Create service counters, assign staff, and track real-time status — open, busy, or closed — across every branch.",
  },
  {
    icon: <Building2 className="h-5 w-5 text-white" />,
    title: "Multi-Branch Support",
    desc: "Manage dozens of branches from one dashboard. Each branch has its own services, counters, and staff.",
  },
  {
    icon: <CalendarCheck className="h-5 w-5 text-white" />,
    title: "Appointments",
    desc: "Let customers book slots in advance. Walk-ins and appointments share the same queue — no separate systems.",
  },
  {
    icon: <Bell className="h-5 w-5 text-white" />,
    title: "Real-time Notifications",
    desc: "Customers and staff get instant alerts when tokens are called, service starts, or status changes.",
  },
  {
    icon: <Activity className="h-5 w-5 text-white" />,
    title: "Visit History",
    desc: "Every completed service is logged — arrival, start, end times, wait duration, and feedback — automatically.",
  },
  {
    icon: <BarChart3 className="h-5 w-5 text-white" />,
    title: "Staff Performance",
    desc: "Track how many tokens each counter and staff member has served. Spot bottlenecks and reward your top performers.",
  },
  {
    icon: <ShieldCheck className="h-5 w-5 text-white" />,
    title: "Role-Based Access",
    desc: "Admins see everything. Managers run their branches. Staff manage their counters. Clean, safe access control.",
  },
];

const steps = [
  {
    step: "01",
    title: "Set up your branches",
    desc: "Add each office or branch with its city, address, and capacity. Everything is branch-scoped from day one.",
  },
  {
    step: "02",
    title: "Create services",
    desc: "Define what each branch offers — Account Opening, Loan Inquiry, OPD — with estimated service durations.",
  },
  {
    step: "03",
    title: "Assign counters and staff",
    desc: "Create counters for each service, assign staff members, and set them open. The system handles the rest.",
  },
  {
    step: "04",
    title: "Start issuing tokens",
    desc: "Staff issues a token, it gets auto-assigned to an open counter, customer is notified, service is tracked.",
  },
];

const stats = [
  { value: "50k+", label: "Tokens issued daily" },
  { value: "60%", label: "Avg wait time reduced" },
  { value: "200+", label: "Branches running" },
  { value: "99.9%", label: "Uptime guaranteed" },
];

const useCases = [
  {
    icon: <Landmark className="h-6 w-6" />,
    title: "Banks & Financial Services",
    desc: "Manage account, loan, and cash counter queues across all branches. Reduce walk-outs with predictable wait times.",
    tags: ["Token Queues", "Counter Tracking", "Appointment Booking"],
  },
  {
    icon: <Hospital className="h-6 w-6" />,
    title: "Hospitals & Clinics",
    desc: "Handle OPD, lab, pharmacy, and billing counters from one system. Separate queues, one dashboard.",
    tags: ["OPD Management", "Priority Tokens", "Visit History"],
  },
  {
    icon: <BadgeCheck className="h-6 w-6" />,
    title: "Government Offices",
    desc: "Eliminate paper token chaos. Issue digital tokens for each service window and let citizens wait from anywhere.",
    tags: ["Multi-window", "Notifications", "Analytics"],
  },
  {
    icon: <Wallet className="h-6 w-6" />,
    title: "Service Centers",
    desc: "Telecom, insurance, utilities — any service center with walk-in traffic benefits from organized queue flow.",
    tags: ["Staff Performance", "Branch Reports", "Real-time Status"],
  },
];

const plans = [
  {
    name: "Starter",
    price: "Free",
    desc: "For a single branch",
    features: [
      "1 branch",
      "Up to 5 counters",
      "Unlimited tokens",
      "Basic visit history",
      "Email support",
    ],
    cta: "Get Started",
    highlight: false,
  },
  {
    name: "Growth",
    price: "₹2,999",
    per: "/mo",
    desc: "For growing operations",
    features: [
      "Unlimited branches",
      "Unlimited counters",
      "Appointments module",
      "Staff performance reports",
      "Real-time notifications",
      "Priority support",
    ],
    cta: "Start Free Trial",
    highlight: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    desc: "For large organisations",
    features: [
      "Everything in Growth",
      "Custom integrations",
      "Dedicated account manager",
      "On-premise deployment",
      "SLA guarantee",
    ],
    cta: "Contact Us",
    highlight: false,
  },
];

// ─── Navbar ───────────────────────────────────────────────────────────────────

const Navbar = ({ isAuth }) => {
  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed inset-x-0 top-0 z-50 py-4 px-4 bg-[var(--nm-bg)]/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3 rounded-full bg-[var(--nm-surface)] shadow-[var(--nm-raised-sm)]">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[var(--nm-accent)] to-[var(--nm-accent-dark)] shadow-[var(--nm-raised-sm)]">
            <ScanLine className="h-4 w-4 text-white" />
          </div>
          <span className="text-lg font-semibold tracking-tight text-[var(--nm-text)]">QueueFlow</span>
        </div>

        <div className="hidden items-center gap-6 text-sm font-medium text-[var(--nm-text-muted)] md:flex">
          <a href="#features" className="transition hover:text-[var(--nm-accent-dark)]">Features</a>
          <a href="#how-it-works" className="transition hover:text-[var(--nm-accent-dark)]">How It Works</a>
          <a href="#built-for" className="transition hover:text-[var(--nm-accent-dark)]">Who It's For</a>
          <a href="#pricing" className="transition hover:text-[var(--nm-accent-dark)]">Pricing</a>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {isAuth ? (
            <Link
              to="/dashboard"
              className="nm-btn-primary inline-flex items-center justify-center h-10 px-6 font-semibold text-sm !rounded-full"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="nm-btn-secondary inline-flex items-center justify-center h-10 px-6 font-semibold text-sm !rounded-full"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="nm-btn-primary inline-flex items-center justify-center h-10 px-6 font-semibold text-sm !rounded-full"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button className="md:hidden p-1 rounded-full nm-circle-inset h-9 w-9 flex items-center justify-center text-[var(--nm-text)]" onClick={() => setOpen((prev) => !prev)} aria-label="Toggle menu">
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {open && (
        <div className="mx-4 mt-2 p-6 rounded-2xl bg-[var(--nm-bg)] shadow-[var(--nm-raised-sm)] md:hidden">
          <div className="flex flex-col gap-4 text-sm font-semibold text-[var(--nm-text-muted)]">
            <a href="#features" onClick={() => setOpen(false)} className="hover:text-[var(--nm-text)]">Features</a>
            <a href="#how-it-works" onClick={() => setOpen(false)} className="hover:text-[var(--nm-text)]">How It Works</a>
            <a href="#built-for" onClick={() => setOpen(false)} className="hover:text-[var(--nm-text)]">Who It's For</a>
            <a href="#pricing" onClick={() => setOpen(false)} className="hover:text-[var(--nm-text)]">Pricing</a>
            <div className="mt-2 flex flex-col gap-3 border-t border-[var(--nm-shadow-dark)]/40 pt-4">
              <Link to="/login" onClick={() => setOpen(false)} className="hover:text-[var(--nm-text)]">Sign In</Link>
              <Link
                to="/register"
                onClick={() => setOpen(false)}
                className="nm-btn-primary inline-flex items-center justify-center h-11 w-full !rounded-full"
              >
                Get Started Free
              </Link>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

// ─── Hero ─────────────────────────────────────────────────────────────────────

const HeroSection = ({ isAuth }) => (
  <section className="bg-[var(--nm-bg)] px-4 pb-20 pt-36">
    <div className="mx-auto max-w-4xl text-center space-y-6">
      <div className="inline-flex items-center gap-2 nm-badge nm-badge-accent px-4 py-2 font-semibold">
        <Sparkles className="h-4 w-4" />
        Queue management platform
      </div>

      <h1 className="text-5xl font-extrabold leading-tight tracking-tight text-[var(--nm-text)] sm:text-7xl">
        Shorter waits.
        <br />
        <span className="nm-text-accent">Happier customers.</span>
      </h1>

      <p className="mx-auto max-w-2xl text-base leading-relaxed text-[var(--nm-text-muted)] sm:text-lg">
        QueueFlow gives banks, hospitals, and service centres a smarter way to manage foot traffic — tokens, counters, appointments, and analytics in one clean dashboard.
      </p>

      <div className="pt-4 flex flex-col items-center justify-center gap-4 sm:flex-row">
        {isAuth ? (
          <Link
            to="/dashboard"
            className="nm-btn-primary inline-flex items-center justify-center h-12 px-10 font-semibold gap-3 !rounded-full transition-all hover:px-12"
          >
            Go to Dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <>
            <Link
              to="/register"
              className="nm-btn-primary inline-flex items-center justify-center h-12 px-10 font-semibold gap-3 !rounded-full transition-all hover:px-12"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#how-it-works"
              className="nm-btn-secondary inline-flex items-center justify-center h-12 px-10 font-semibold !rounded-full"
            >
              See How It Works
            </a>
          </>
        )}
      </div>

      <div className="pt-6 flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-[var(--nm-text-muted)]">
        {["No credit card required", "Free plan available", "5-minute setup"].map((item) => (
          <span key={item} className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[var(--nm-success)]" />
            {item}
          </span>
        ))}
      </div>
    </div>
  </section>
);

// ─── Stats ────────────────────────────────────────────────────────────────────

const StatsStrip = () => (
  <section className="bg-[var(--nm-bg)] px-4 py-12">
    <div className="mx-auto max-w-5xl px-6 py-8 nm-inset rounded-2xl">
      <div className="grid grid-cols-2 gap-8 text-center sm:grid-cols-4">
        {stats.map((item) => (
          <div key={item.label} className="space-y-2">
            <p className="text-3xl font-bold text-[var(--nm-text)]">{item.value}</p>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">{item.label}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ─── Features ─────────────────────────────────────────────────────────────────

const FeaturesSection = () => (
  <section id="features" className="bg-[var(--nm-bg)] px-4 py-20">
    <div className="mx-auto max-w-6xl">
      <div className="text-center space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">Features</p>
        <h2 className="text-3xl font-bold tracking-tight text-[var(--nm-text)] sm:text-4xl">
          Everything your operations team needs
        </h2>
        <p className="mx-auto max-w-2xl text-sm text-[var(--nm-text-muted)]">
          Built for service-heavy organisations tired of paper tokens, manual logs, and no visibility into what's happening at the counter.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((item) => (
          <div key={item.title} className="nm-card nm-card-interactive flex flex-col justify-between">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full nm-circle-accent">
                {item.icon}
              </div>
              <h3 className="mt-5 text-base font-semibold text-[var(--nm-text)]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--nm-text-muted)]">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ─── How It Works ─────────────────────────────────────────────────────────────

const HowItWorksSection = () => (
  <section id="how-it-works" className="bg-[var(--nm-bg)] px-4 py-20">
    <div className="mx-auto max-w-5xl">
      <div className="text-center space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">Process</p>
        <h2 className="text-3xl font-bold tracking-tight text-[var(--nm-text)] sm:text-4xl">
          Up and running in 4 steps
        </h2>
        <p className="mx-auto max-w-2xl text-sm text-[var(--nm-text-muted)]">
          No IT team required. Any manager can set up a branch and start serving customers the same day.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2">
        {steps.map((item) => (
          <div key={item.step} className="nm-card flex flex-col justify-between">
            <div>
              <p className="text-4xl font-extrabold text-[var(--nm-accent-dark)]">{item.step}</p>
              <h3 className="mt-4 text-base font-semibold text-[var(--nm-text)]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--nm-text-muted)]">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ─── Built For ────────────────────────────────────────────────────────────────

const BuiltForSection = () => (
  <section id="built-for" className="bg-[var(--nm-bg)] px-4 py-20">
    <div className="mx-auto max-w-5xl">
      <div className="text-center space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">Use cases</p>
        <h2 className="text-3xl font-bold tracking-tight text-[var(--nm-text)] sm:text-4xl">
          Built for any service-counter business
        </h2>
        <p className="mx-auto max-w-2xl text-sm text-[var(--nm-text-muted)]">
          If customers walk in and wait to be served, QueueFlow brings order to the chaos.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2">
        {useCases.map((item) => (
          <div key={item.title} className="nm-card flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full nm-circle-inset text-[var(--nm-accent-dark)]">
                  {item.icon}
                </div>
                <h3 className="text-base font-semibold text-[var(--nm-text)]">{item.title}</h3>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[var(--nm-text-muted)]">{item.desc}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {item.tags.map((tag) => (
                  <span key={tag} className="nm-badge nm-badge-muted">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ─── Pricing ──────────────────────────────────────────────────────────────────

const PricingSection = () => (
  <section id="pricing" className="bg-[var(--nm-bg)] px-4 py-20">
    <div className="mx-auto max-w-5xl">
      <div className="text-center space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">Pricing</p>
        <h2 className="text-3xl font-bold tracking-tight text-[var(--nm-text)] sm:text-4xl">
          Simple, transparent pricing
        </h2>
        <p className="text-sm text-[var(--nm-text-muted)]">No per-token fees. No hidden charges. Cancel anytime.</p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`p-6 rounded-2xl flex flex-col justify-between ${
              plan.highlight
                ? "bg-gradient-to-br from-[var(--nm-accent)] to-[var(--nm-accent-dark)] text-white shadow-[var(--nm-inset-sm)] ring-2 ring-[var(--nm-accent-glow)]"
                : "nm-card"
            }`}
          >
            <div>
              <p className={`text-xs font-bold uppercase tracking-[0.16em] ${plan.highlight ? "text-white/80" : "text-[var(--nm-text-muted)]"}`}>
                {plan.name}
              </p>
              <div className="mt-4 flex items-end gap-1">
                <span className="text-4xl font-extrabold leading-none">{plan.price}</span>
                {plan.per && (
                  <span className={plan.highlight ? "text-white/80" : "text-[var(--nm-text-muted)]"}>{plan.per}</span>
                )}
              </div>
              <p className={`mt-3 text-sm ${plan.highlight ? "text-white/80" : "text-[var(--nm-text-muted)]"}`}>{plan.desc}</p>
              <ul className="mt-6 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className={`flex items-start gap-2 text-sm ${plan.highlight ? "text-white/90" : "text-[var(--nm-text)]"}`}>
                    <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${plan.highlight ? "text-white" : "text-[var(--nm-accent-dark)]"}`} />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
            <Link
              to="/register"
              className={`mt-8 inline-flex h-12 w-full items-center justify-center gap-3 rounded-full px-8 text-sm font-semibold transition ${
                plan.highlight
                  ? "bg-white text-[var(--nm-accent-dark)] hover:shadow-[var(--nm-raised-sm)] animate-pulse"
                  : "nm-btn-primary"
              }`}
            >
              {plan.cta}
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ─── CTA ──────────────────────────────────────────────────────────────────────

const CTASection = ({ isAuth }) => (
  <section className="bg-[var(--nm-bg)] px-4 py-20">
    <div className="mx-auto max-w-3xl nm-card p-8 text-center sm:p-12 space-y-6">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full nm-circle-inset text-[var(--nm-accent-dark)]">
        <Clock3 className="h-5 w-5" />
      </div>
      <h2 className="text-3xl font-bold tracking-tight text-[var(--nm-text)]">
        Ready to cut your wait times?
      </h2>
      <p className="mx-auto max-w-xl text-sm leading-relaxed text-[var(--nm-text-muted)]">
        Join organisations already serving customers faster with QueueFlow's unified platform. Setup takes under 5 minutes.
      </p>
      <div className="flex flex-col items-center justify-center gap-3 sm:flex-row pt-2">
        {isAuth ? (
          <Link
            to="/dashboard"
            className="nm-btn-primary inline-flex items-center justify-center h-12 px-10 font-semibold gap-3 !rounded-full transition-all hover:px-12"
          >
            Go to Dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <Link
            to="/register"
            className="nm-btn-primary inline-flex items-center justify-center h-12 px-10 font-semibold gap-3 !rounded-full transition-all hover:px-12"
          >
            Get Started Free
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-[var(--nm-text-muted)]">
        {["No credit card required", "Free plan available", "5-minute setup"].map((item) => (
          <span key={item} className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[var(--nm-success)]" />
            {item}
          </span>
        ))}
      </div>
    </div>
  </section>
);

// ─── Footer ───────────────────────────────────────────────────────────────────

const Footer = () => (
  <footer className="bg-[var(--nm-bg-dark)] px-4 pb-8 pt-16">
    <div className="mx-auto max-w-5xl">
      <div className="mb-12 flex flex-col justify-between gap-10 sm:flex-row">
        <div className="max-w-xs space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[var(--nm-accent)] to-[var(--nm-accent-dark)] shadow-[var(--nm-raised-sm)]">
              <ScanLine className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-[var(--nm-text)]">QueueFlow</span>
          </div>
          <p className="text-sm leading-relaxed text-[var(--nm-text-muted)]">
            Smart queue management for service-counter businesses. Shorter waits, happier customers.
          </p>
        </div>

        <div className="flex gap-16">
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">Product</p>
            <div className="flex flex-col gap-2.5 text-sm text-[var(--nm-text-muted)]">
              <a href="#features" className="transition hover:text-[var(--nm-text)]">Features</a>
              <a href="#how-it-works" className="transition hover:text-[var(--nm-text)]">How It Works</a>
              <a href="#built-for" className="transition hover:text-[var(--nm-text)]">Who It's For</a>
              <a href="#pricing" className="transition hover:text-[var(--nm-text)]">Pricing</a>
            </div>
          </div>
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">Account</p>
            <div className="flex flex-col gap-2.5 text-sm text-[var(--nm-text-muted)]">
              <Link to="/login" className="transition hover:text-[var(--nm-text)]">Sign In</Link>
              <Link to="/privacy" className="transition hover:text-[var(--nm-text)]">Privacy Policy</Link>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center justify-between gap-4 border-t border-[var(--nm-shadow-dark)]/40 pt-6 text-xs text-[var(--nm-text-muted)] sm:flex-row">
        <p>© {new Date().getFullYear()} QueueFlow. All rights reserved.</p>
        <div className="flex items-center gap-4">
          <Link to="/privacy" className="transition hover:text-[var(--nm-text)]">Privacy Policy</Link>
        </div>
      </div>
    </div>
  </footer>
);

// ─── Page entry ───────────────────────────────────────────────────────────────

const Landing = () => {
  const { isAuth } = useAuth();

  return (
    <div className="min-h-screen bg-[var(--nm-bg)]">
      <Navbar isAuth={isAuth} />
      <HeroSection isAuth={isAuth} />
      <StatsStrip />
      <FeaturesSection />
      <HowItWorksSection />
      <BuiltForSection />
      <PricingSection />
      <CTASection isAuth={isAuth} />
      <Footer />
    </div>
  );
};

export default Landing;