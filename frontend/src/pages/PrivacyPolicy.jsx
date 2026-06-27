import React from "react";
import { Link } from "react-router-dom";
import { Shield, Mail, ScanLine, ArrowLeft } from "lucide-react";

// ─── Data ────────────────────────────────────────────────────────────────────

const toc = [
  { id: "information-we-collect", title: "Information we collect" },
  { id: "how-we-use-it", title: "How we use it" },
  { id: "who-can-see-your-data", title: "Who can see your data" },
  { id: "data-retention", title: "Data retention" },
  { id: "your-rights", title: "Your rights" },
  { id: "cookies", title: "Cookies & sessions" },
  { id: "security", title: "Security" },
  { id: "changes", title: "Changes to this policy" },
];

const sections = [
  {
    id: "information-we-collect",
    title: "Information we collect",
    content: [
      {
        subtitle: "Account information",
        text: "When you register, we collect your name, email address, phone number, and role. Passwords are hashed with bcrypt and are never stored in plain text or accessible to anyone.",
      },
      {
        subtitle: "Queue & token data",
        text: "We record every token issued — the branch, service, queue position, priority, timestamps for arrival, calling, serving, and completion — as part of normal queue operations.",
      },
      {
        subtitle: "Visit history",
        text: "Each completed service visit is logged with arrival time, service start time, end time, calculated wait duration, service duration, and whether feedback was given.",
      },
      {
        subtitle: "Appointment records",
        text: "Appointment bookings store the requester, chosen branch and service, requested date/time, preferred slot, notes, confirmation status, and current status.",
      },
      {
        subtitle: "Notifications",
        text: "We store notification records (token called, service started, service completed, token cancelled) linked to the relevant token or appointment. These are used to display your notification history.",
      },
      {
        subtitle: "Usage data",
        text: "We do not collect browser telemetry, device fingerprints, or third-party analytics. Server logs (IP address, request path, timestamp) are retained for security purposes for 30 days.",
      },
    ],
  },
  {
    id: "how-we-use-it",
    title: "How we use it",
    content: [
      {
        subtitle: "Running the queue system",
        text: "Your account data, token records, and branch information are used to operate the queue — issuing tokens, assigning counters, notifying customers, and updating statuses.",
      },
      {
        subtitle: "Analytics and reporting",
        text: "Aggregated, non-personal data from tokens and visit history is used to generate the dashboard (total tokens, average wait times, staff performance). No data is sold or shared with advertisers.",
      },
      {
        subtitle: "Notifications",
        text: "We send in-app notifications when your token is called, when service starts, and when it completes. We do not send unsolicited marketing messages.",
      },
      {
        subtitle: "Support and troubleshooting",
        text: "When you contact support, we may access your account information and recent queue records to help resolve issues. Support staff are bound by confidentiality.",
      },
    ],
  },
  {
    id: "who-can-see-your-data",
    title: "Who can see your data",
    content: [
      {
        subtitle: "Role-based visibility",
        text: "Admins can see all data across all branches. Managers see data within their assigned branches. Staff see only the counters and tokens they manage. Users see only their own tokens, appointments, and visit history.",
      },
      {
        subtitle: "No third-party sharing",
        text: "We do not sell, rent, or share your personal data with third parties for marketing or analytics purposes. We do not use advertising networks.",
      },
      {
        subtitle: "Legal obligations",
        text: "We may disclose data if required by law, a court order, or regulatory authority. We will notify you of any such request unless prohibited from doing so by law.",
      },
      {
        subtitle: "Infrastructure providers",
        text: "Your data is hosted on servers operated by our cloud infrastructure provider. They process data on our behalf under data processing agreements and have no independent right to access your data.",
      },
    ],
  },
  {
    id: "data-retention",
    title: "Data retention",
    content: [
      {
        subtitle: "Active accounts",
        text: "Account data is retained for as long as your account is active. If you request account deletion, all personal data is permanently removed within 30 days.",
      },
      {
        subtitle: "Visit history and tokens",
        text: "Completed visit records and token data are retained for 12 months by default. After that, records are anonymised (name and contact details removed) and retained only for aggregate analytics.",
      },
      {
        subtitle: "Notifications",
        text: "Notification records are retained for 90 days, after which they are automatically purged.",
      },
      {
        subtitle: "Server logs",
        text: "Server access logs are retained for 30 days for security monitoring. They are then permanently deleted.",
      },
    ],
  },
  {
    id: "your-rights",
    title: "Your rights",
    content: [
      {
        subtitle: "Access",
        text: "You can request a copy of all personal data we hold about you at any time. We will respond within 7 business days.",
      },
      {
        subtitle: "Correction",
        text: "You can update your name, email, and phone number from your profile settings. If you believe other data is incorrect, contact us and we will correct it promptly.",
      },
      {
        subtitle: "Deletion",
        text: "You can request deletion of your account and all associated personal data. Requests are processed within 30 days. Note that anonymised aggregate data (with no connection to your identity) may be retained.",
      },
      {
        subtitle: "Portability",
        text: "You can request your data in a structured, machine-readable format (JSON). Contact our privacy team to make a portability request.",
      },
    ],
  },
  {
    id: "cookies",
    title: "Cookies & sessions",
    content: [
      {
        subtitle: "Authentication cookie",
        text: "We use a single HTTP-only, secure cookie to maintain your session after login. This cookie contains a signed JWT token and expires after 7 days. It cannot be accessed by JavaScript.",
      },
      {
        subtitle: "No tracking cookies",
        text: "We do not use advertising cookies, cross-site tracking pixels, or third-party analytics scripts. The only cookie we set is the authentication cookie described above.",
      },
    ],
  },
  {
    id: "security",
    title: "Security",
    content: [
      {
        subtitle: "Password storage",
        text: "All passwords are hashed with bcrypt (cost factor 12) before storage. Plain-text passwords are never logged or stored.",
      },
      {
        subtitle: "Data in transit",
        text: "All connections between your browser and our servers use HTTPS with TLS 1.2 or higher. Unencrypted HTTP connections are redirected to HTTPS.",
      },
      {
        subtitle: "Access control",
        text: "Every API endpoint is protected by middleware. Role checks ensure that users can only access data their role permits.",
      },
      {
        subtitle: "Reporting vulnerabilities",
        text: "If you discover a security issue, please report it to privacy@queueflow.app. We investigate all reports and aim to respond within 48 hours.",
      },
    ],
  },
  {
    id: "changes",
    title: "Changes to this policy",
    content: [
      {
        subtitle: "Notification of changes",
        text: "If we make material changes to this policy, we will notify all active users by email at least 14 days before the changes take effect.",
      },
      {
        subtitle: "Version history",
        text: "The effective date at the top of this page reflects the date of the most recent update. By continuing to use QueueFlow after changes take effect, you accept the updated policy.",
      },
    ],
  },
];

// ─── Navbar ───────────────────────────────────────────────────────────────────

const Navbar = () => (
  <nav className="fixed inset-x-0 top-0 z-50 py-4 px-4 bg-[var(--nm-bg)]/80 backdrop-blur-md">
    <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3 rounded-full bg-[var(--nm-surface)] shadow-[var(--nm-raised-sm)]">
      <Link to="/" className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[var(--nm-accent)] to-[var(--nm-accent-dark)] shadow-[var(--nm-raised-sm)]">
          <ScanLine className="h-4 w-4 text-white" />
        </div>
        <span className="text-lg font-semibold tracking-tight text-[var(--nm-text)]">QueueFlow</span>
      </Link>
      <div className="flex items-center gap-3">
        <Link
          to="/"
          className="nm-btn-secondary h-10 px-5 font-semibold text-sm gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <Link
          to="/login"
          className="nm-btn-primary h-10 px-5 font-semibold text-sm"
        >
          Sign In
        </Link>
      </div>
    </div>
  </nav>
);

// ─── Hero ─────────────────────────────────────────────────────────────────────

const PolicyHero = () => (
  <section className="bg-[var(--nm-bg)] px-4 pb-16 pt-36 text-center">
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full nm-circle-accent">
        <Shield className="h-6 w-6 text-white" />
      </div>
      <h1 className="text-4xl font-extrabold tracking-tight text-[var(--nm-text)] sm:text-5xl">
        Privacy Policy
      </h1>
      <p className="mx-auto max-w-xl text-base leading-relaxed text-[var(--nm-text-muted)]">
        We take your privacy seriously. This policy explains exactly what data QueueFlow collects, why we collect it, and what rights you have over it.
      </p>
      <div className="inline-flex items-center nm-badge nm-badge-muted px-4 py-2 font-semibold">
        Last updated May 26, 2026
      </div>
    </div>
  </section>
);

// ─── Content ──────────────────────────────────────────────────────────────────

const PolicyContent = () => (
  <section className="bg-[var(--nm-bg)] px-4 py-16">
    <div className="mx-auto flex max-w-6xl flex-col gap-10 lg:flex-row">

      {/* Sticky sidebar TOC */}
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-28 space-y-2 p-4 nm-inset rounded-2xl">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--nm-text-muted)] px-3">
            On this page
          </p>
          {toc.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="block rounded-lg px-3 py-2 text-sm text-[var(--nm-text-muted)] transition hover:text-[var(--nm-accent-dark)]"
            >
              {item.title}
            </a>
          ))}
          <a
            href="#contact"
            className="block rounded-lg px-3 py-2 text-sm text-[var(--nm-text-muted)] transition hover:text-[var(--nm-accent-dark)] border-t border-[var(--nm-shadow-dark)]/40 mt-2 pt-3"
          >
            Contact us
          </a>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 space-y-12">

        {/* Intro card */}
        <div className="nm-card leading-relaxed text-[var(--nm-text-muted)]">
          <p className="text-sm">
            This Privacy Policy applies to all users of{" "}
            <span className="font-semibold text-[var(--nm-text)]">QueueFlow</span> — including admins, managers, and staff. By creating an account or using QueueFlow, you agree to the collection and use of information as described in this policy. If you have questions, contact us at{" "}
            <a
              href="mailto:privacy@queueflow.app"
              className="font-semibold text-[var(--nm-text)] underline underline-offset-2 transition hover:text-[var(--nm-accent-dark)]"
            >
              privacy@queueflow.app
            </a>.
          </p>
        </div>

        {/* Policy sections */}
        {sections.map((section) => (
          <div key={section.id} id={section.id} className="scroll-mt-28 space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--nm-shadow-dark)]/40" />
              <h2 className="text-lg font-bold text-[var(--nm-text)]">{section.title}</h2>
              <div className="h-px flex-1 bg-[var(--nm-shadow-dark)]/40" />
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {section.content.map((item, index) => (
                <div
                  key={index}
                  className={`nm-card ${
                    section.content.length % 2 !== 0 && index === section.content.length - 1
                      ? "sm:col-span-2"
                      : ""
                  }`}
                >
                  <h3 className="text-sm font-bold text-[var(--nm-text)]">{item.subtitle}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--nm-text-muted)]">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Contact CTA */}
        <div
          id="contact"
          className="scroll-mt-28 p-8 rounded-3xl bg-gradient-to-br from-[var(--nm-accent)] to-[var(--nm-accent-dark)] text-white shadow-[var(--nm-inset-sm)] ring-2 ring-[var(--nm-accent-glow)] sm:flex sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20">
              <Mail className="h-5 w-5 text-white" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold">Have a privacy concern?</h3>
              <p className="max-w-md text-xs leading-relaxed text-white/80">
                Reach out to our privacy team. We respond to all requests within 2 business days and handle every data request personally.
              </p>
            </div>
          </div>
          <a
            href="mailto:privacy@queueflow.app"
            className="mt-6 inline-flex h-12 items-center rounded-full bg-white px-6 text-sm font-semibold text-[var(--nm-accent-dark)] transition hover:shadow-[var(--nm-raised-sm)] sm:mt-0"
          >
            Contact us
          </a>
        </div>

      </div>
    </div>
  </section>
);

// ─── Footer ───────────────────────────────────────────────────────────────────

const PolicyFooter = () => (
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
              <Link to="/" className="transition hover:text-[var(--nm-text)]">Home</Link>
              <Link to="/login" className="transition hover:text-[var(--nm-text)]">Sign In</Link>
            </div>
          </div>
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">Legal</p>
            <div className="flex flex-col gap-2.5 text-sm text-[var(--nm-text-muted)]">
              <Link to="/privacy" className="transition hover:text-[var(--nm-text)]">Privacy Policy</Link>
              <a href="mailto:privacy@queueflow.app" className="transition hover:text-[var(--nm-text)]">Contact</a>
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

// ─── Page ─────────────────────────────────────────────────────────────────────

const PrivacyPolicy = () => (
  <div className="min-h-screen bg-[var(--nm-bg)]">
    <Navbar />
    <PolicyHero />
    <PolicyContent />
    <PolicyFooter />
  </div>
);

export default PrivacyPolicy;