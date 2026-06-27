import React from "react";

const StatCard = ({ title, value, subtitle, icon: Icon }) => (
  <div className="nm-raised-sm p-5 transition-all duration-300 hover:shadow-[1px_1px_2px_var(--nm-shadow-dark),-1px_-1px_2px_var(--nm-shadow-light)] hover:translate-y-[1px]" style={{ borderRadius: 'var(--nm-radius)' }}>
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--nm-text-muted)' }}>{title}</p>
        <p className="mt-2 text-3xl font-semibold nm-text-accent">{value ?? "—"}</p>
        {subtitle && <p className="mt-1 text-xs" style={{ color: 'var(--nm-text-muted)' }}>{subtitle}</p>}
      </div>
      {Icon && (
        <div className="nm-circle-inset h-10 w-10 shrink-0">
          <Icon className="h-4 w-4" style={{ color: 'var(--nm-accent)' }} />
        </div>
      )}
    </div>
  </div>
);

export default StatCard;