import React from "react";

const EmptyState = ({ text = "No data found." }) => (
  <div
    className="nm-inset flex min-h-[120px] items-center justify-center px-6 py-10"
    style={{ borderRadius: 'var(--nm-radius)' }}
  >
    <p className="text-center text-sm" style={{ color: 'var(--nm-text-muted)' }}>{text}</p>
  </div>
);

export default EmptyState;