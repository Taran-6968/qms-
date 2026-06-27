import { useState, useMemo } from "react";

const getNestedValue = (obj, key) => {
  return key.split(".").reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : ""), obj);
};

const useSearchFilter = (data = [], { searchKeys = [], filters = [] } = {}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState({});

  const setFilter = (key, value) => setActiveFilters((prev) => ({ ...prev, [key]: value }));
  const clearFilters = () => { setSearchQuery(""); setActiveFilters({}); };

  const hasActiveFilters = searchQuery.trim() !== "" || Object.values(activeFilters).some((v) => v && v !== "");

  const filteredData = useMemo(() => {
    let result = data;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((item) =>
        searchKeys.some((key) => String(getNestedValue(item, key)).toLowerCase().includes(q))
      );
    }
    filters.forEach(({ key }) => {
      const val = activeFilters[key];
      if (val && val !== "") {
        result = result.filter((item) => String(getNestedValue(item, key)) === String(val));
      }
    });
    return result;
  }, [data, searchQuery, activeFilters, searchKeys, filters]);

  return { searchQuery, setSearchQuery, activeFilters, setFilter, clearFilters, filteredData, resultCount: filteredData.length, hasActiveFilters };
};

export default useSearchFilter;