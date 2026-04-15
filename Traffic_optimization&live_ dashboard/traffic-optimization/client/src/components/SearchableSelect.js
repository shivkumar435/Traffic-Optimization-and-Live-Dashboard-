import React, { useState, useRef, useEffect } from 'react';

/**
 * SearchableSelect — a dropdown with type-to-search filtering.
 *
 * Props:
 *   options     — array of { value, label }
 *   value       — currently selected value
 *   onChange    — callback(value)
 *   placeholder — placeholder text when nothing is selected
 */
const SearchableSelect = ({ options = [], value, onChange, placeholder = '-- Select --' }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Find label for current value
  const selectedLabel = options.find((o) => o.value === value)?.label || '';

  // Filter options by search text, then sort alphabetically
  const filtered = options
    .filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => a.label.localeCompare(b.label));

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus input when dropdown opens
  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  const handleSelect = (val) => {
    onChange(val);
    setOpen(false);
    setSearch('');
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange('');
    setSearch('');
  };

  return (
    <div className={`searchable-select ${open ? 'searchable-select--open' : ''}`} ref={containerRef}>
      {/* Display / trigger area */}
      <div
        className={`searchable-select__control ${open ? 'searchable-select__control--open' : ''}`}
        onClick={() => setOpen(!open)}
      >
        {open ? (
          <input
            ref={inputRef}
            className="searchable-select__input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={selectedLabel || placeholder}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className={`searchable-select__value ${!value ? 'searchable-select__placeholder' : ''}`}>
            {selectedLabel || placeholder}
          </span>
        )}
        <span className="searchable-select__icons">
          {value && (
            <span className="searchable-select__clear" onClick={handleClear} title="Clear">
              ×
            </span>
          )}
          <span className={`searchable-select__arrow ${open ? 'searchable-select__arrow--up' : ''}`}>
            ▾
          </span>
        </span>
      </div>

      {/* Dropdown list */}
      {open && (
        <ul className="searchable-select__menu">
          {filtered.length === 0 ? (
            <li className="searchable-select__no-match">No locations found</li>
          ) : (
            filtered.map((o) => (
              <li
                key={o.value}
                className={`searchable-select__option ${o.value === value ? 'searchable-select__option--selected' : ''}`}
                onClick={() => handleSelect(o.value)}
              >
                {o.label}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};

export default SearchableSelect;
