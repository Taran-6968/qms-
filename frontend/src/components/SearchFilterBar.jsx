import React from "react";
import { Search, X } from "lucide-react";

const SearchFilterBar = ({
  searchQuery, onSearchChange, placeholder = "Search...",
  filters = [], activeFilters = {}, onFilterChange, onClear, hasActiveFilters, resultCount,
}) => (
  <div className="space-y-3">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--nm-text-light)' }} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className="nm-input !pl-10 !pr-4"
        />
      </div>
      {filters.map(({ key, label, options = [], optionLabels }) => (
        <select
          key={key}
          value={activeFilters[key] || ""}
          onChange={(e) => onFilterChange(key, e.target.value)}
          className="nm-select"
        >
          <option value="">{label}: All</option>
          {options.map((opt, i) => (
            <option key={opt} value={opt}>{optionLabels?.[i] ?? opt}</option>
          ))}
        </select>
      ))}
      {hasActiveFilters && (
        <button
          onClick={onClear}
          className="nm-btn-secondary h-[2.75rem] gap-2 px-4 text-sm"
        >
          <X className="h-4 w-4" />
          Clear
        </button>
      )}
    </div>
    {hasActiveFilters && (
      <p className="text-xs" style={{ color: 'var(--nm-text-muted)' }}>{resultCount} result{resultCount !== 1 ? "s" : ""} found</p>
    )}
  </div>
);

export default SearchFilterBar;