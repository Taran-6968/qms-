import { useState } from "react";

const useInput = (initialValue = "") => {
  const [value, setValue] = useState(initialValue);
  return {
    value,
    setValue,
    bind: {
      value,
      onChange: (e) => setValue(e.target.type === "checkbox" ? e.target.checked : e.target.value),
    },
    reset: () => setValue(initialValue),
  };
};

export default useInput;