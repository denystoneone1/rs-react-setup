import { useId, useState } from 'react';
import type { ChangeEvent, SubmitEvent } from 'react';
import type { Units } from '../types';
import { isUnits } from '../utils/isUnits';

interface SearchBarProps {
  isLoading: boolean;
  onSearch: (city: string, units: Units) => void;
}

interface UnitsSelectProps {
  value: Units;
  onChange: (units: Units) => void;
}

function UnitsSelect({ value, onChange }: UnitsSelectProps) {
  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    if (isUnits(event.target.value)) {
      onChange(event.target.value);
    }
  }

  return (
    <label className="search-bar__field search-bar__field--units">
      <span className="search-bar__label">Units</span>
      <select name="units" value={value} onChange={handleChange}>
        <option value="metric">Metric (°C)</option>
        <option value="imperial">Imperial (°F)</option>
      </select>
    </label>
  );
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
    >
      <circle cx="10" cy="10" r="7" />
      <path d="m16 16 5 5" />
    </svg>
  );
}

export function SearchBar({ isLoading, onSearch }: SearchBarProps) {
  const [city, setCity] = useState('');
  const [units, setUnits] = useState<Units>('metric');
  const [validationError, setValidationError] = useState('');
  const id = useId();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedCity = city.trim();
    if (!trimmedCity) {
      setValidationError('Please enter a city name.');
      return;
    }
    setValidationError('');
    onSearch(trimmedCity, units);
  }

  return (
    <search>
      <form className="search-bar" onSubmit={handleSubmit}>
        <div className="search-bar__row">
          <label className="search-bar__field">
            <span className="search-bar__label">City</span>
            <input
              type="search"
              name="city"
              placeholder="Enter a city name"
              autoComplete="off"
              value={city}
              aria-invalid={validationError ? true : undefined}
              aria-describedby={validationError ? `${id}-error` : undefined}
              onChange={(event) => setCity(event.target.value)}
            />
          </label>
          <UnitsSelect value={units} onChange={setUnits} />
          <button type="submit" className="button button--primary" disabled={isLoading}>
            <SearchIcon />
            {isLoading ? 'Searching...' : 'Search'}
          </button>
        </div>
        {validationError && (
          <p id={`${id}-error`} className="field-error" role="alert">
            {validationError}
          </p>
        )}
      </form>
    </search>
  );
}
