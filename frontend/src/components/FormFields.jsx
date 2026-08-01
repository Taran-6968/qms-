import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const labelClass = "mb-1.5 block text-sm font-medium";
const errorClass = "mt-1 text-xs font-medium";

const DATE_TYPES = ["datetime-local", "date", "time"];

export const InputField = ({ label, error, type, ...props }) => {
  const [showPassword, setShowPassword] = useState(false);
  const isDateType = DATE_TYPES.includes(type);
  const isPassword = type === "password";
  const actualType = isPassword ? (showPassword ? "text" : "password") : type;

  return (
    <div>
      {label && <label className={labelClass} style={{ color: 'var(--nm-text)' }}>{label}</label>}
      <div className="relative">
        <input
          className={isDateType || isPassword ? "nm-input pr-10" : "nm-input"}
          style={isDateType ? { borderRadius: 'var(--nm-radius)' } : undefined}
          type={actualType}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--nm-text-muted)] hover:text-[var(--nm-text)] focus:outline-none"
            title={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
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