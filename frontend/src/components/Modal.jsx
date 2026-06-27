import React, { useEffect } from "react";
import { X } from "lucide-react";

const Modal = ({ open, onClose, title, children, size = "md" }) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => { if (e.key === "Escape") onClose?.(); };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const sizeClass = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  }[size] || "max-w-xl";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center nm-fade-in" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div className="fixed inset-0 backdrop-blur-md" style={{ background: 'rgba(49, 52, 75, 0.25)' }} onClick={onClose} />
      {/* Panel */}
      <div
        className={`relative z-10 w-full ${sizeClass} max-h-[90vh] overflow-y-auto nm-raised-lg`}
        style={{ borderRadius: 'var(--nm-radius-lg)', background: 'var(--nm-surface)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5">
          <h2 className="text-lg font-semibold" style={{ color: 'var(--nm-text)' }}>{title}</h2>
          <button
            onClick={onClose}
            className="nm-circle h-9 w-9 transition-all duration-200 hover:shadow-[var(--nm-inset-sm)]"
            aria-label="Close"
            style={{ color: 'var(--nm-text-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {/* Neumorphic divider */}
        <div className="mx-6 h-[2px]" style={{ boxShadow: 'inset 1px 1px 2px var(--nm-shadow-dark), inset -1px -1px 2px var(--nm-shadow-light)', borderRadius: '2px' }} />
        {/* Content */}
        <div className="px-6 py-6">{children}</div>
      </div>
    </div>
  );
};

export default Modal;