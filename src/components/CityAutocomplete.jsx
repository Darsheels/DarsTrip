import { useEffect, useId, useRef, useState } from "react";
import api from "../api";
import "./CityAutocomplete.css";

const DEBOUNCE_MS = 250;
const MIN_CHARS = 2;

export default function CityAutocomplete({
  label,
  name,
  value,
  onChange,
  onSelect,
  placeholder,
  required,
  title,
  className = "",
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const baseId = useId();
  const inputId = `${baseId}-input`;
  const listId = `${baseId}-list`;
  const optionId = (index) => `${baseId}-option-${index}`;

  // The text a picked suggestion put in the field. Picking rewrites `value`,
  // and we don't want to re-query for that exact text. Comparing against the
  // value (instead of a one-shot flag) can't go stale when the picked text
  // happens to equal what was already typed, in which case `value` never
  // changes and the effect below never runs.
  const selectedValue = useRef(null);

  useEffect(() => {
    if (value === selectedValue.current) return;
    selectedValue.current = null;

    const query = value.trim();
    if (query.length < MIN_CHARS) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get("/API/geocode/suggest", {
          params: { q: query },
          signal: controller.signal,
        });
        setSuggestions(data);
        setActiveIndex(-1);
        setOpen(data.length > 0);
      } catch (error) {
        if (error.code === "ERR_CANCELED") return;
        setSuggestions([]);
        setOpen(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const choose = (suggestion) => {
    selectedValue.current = suggestion.displayName;
    onSelect(suggestion);
    setSuggestions([]);
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event) => {
    if (!open || suggestions.length === 0) return;

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((i) => (i + 1) % suggestions.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
        break;
      case "Enter":
        // Only hijack Enter when an option is highlighted; otherwise submit the form.
        if (activeIndex >= 0) {
          event.preventDefault();
          choose(suggestions[activeIndex]);
        }
        break;
      case "Escape":
        setOpen(false);
        setActiveIndex(-1);
        break;
      default:
        break;
    }
  };

  return (
    <div className={`field city-autocomplete ${className}`.trim()}>
      <label htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        type="text"
        name={name}
        value={value}
        placeholder={placeholder}
        required={required}
        title={title}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        onBlur={() => setOpen(false)}
      />

      {open && (
        <ul id={listId} className="suggestion-list" role="listbox">
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.id}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              className={`suggestion-item ${index === activeIndex ? "active" : ""}`}
              // mousedown (not click) so it fires before the input's blur closes the list
              onMouseDown={(event) => {
                event.preventDefault();
                choose(suggestion);
              }}
              onMouseEnter={() => setActiveIndex(index)}
            >
              {suggestion.displayName}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
