import React from "react";

const labelClass = "mb-1.5 block text-sm font-medium";
const errorClass = "mt-1 text-xs font-medium";

const DATE_TYPES = ["datetime-local", "date", "time"];

export const InputField = ({ label, error, type, ...props }) => {
  const isDateType = DATE_TYPES.includes(type);
  return (
    <div>
      {label && <label className={labelClass} style={{ color: 'var(--nm-text)' }}>{label}</label>}
      <input
        className={isDateType ? "nm-input pr-10" : "nm-input"}
        style={isDateType ? { borderRadius: 'var(--nm-radius)' } : undefined}
        type={type}
        {...props}
      />
      {error && <p className={errorClass} style={{ color: 'var(--nm-danger)' }}>{error}</p>}
    </div>
  );
};

export const SelectField = ({ label, error, options = [], optionLabels, placeholder, ...props }) => (
  <div>
    {label && <label className={labelClass} style={{ color: 'var(--nm-text)' }}>{label}</label>}
    <select className="nm-select w-full" {...props}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((opt, i) => (
        <option key={opt} value={opt}>{optionLabels?.[i] ?? opt}</option>
      ))}
    </select>
    {error && <p className={errorClass} style={{ color: 'var(--nm-danger)' }}>{error}</p>}
  </div>
);

export const TextAreaField = ({ label, error, rows = 3, ...props }) => (
  <div>
    {label && <label className={labelClass} style={{ color: 'var(--nm-text)' }}>{label}</label>}
    <textarea
      rows={rows}
      className="nm-textarea"
      {...props}
    />
    {error && <p className={errorClass} style={{ color: 'var(--nm-danger)' }}>{error}</p>}
  </div>
);