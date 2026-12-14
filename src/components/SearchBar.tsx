import { useId, useState } from 'react';
import type { ChangeEvent, SubmitEvent } from 'react';
import type { Units } from '../types';

interface SearchBarProps {
  isLoading: boolean;
  onSearch: (city: string, units: Units) => void;
}

function isUnits(value: string): value is Units {
  return value === 'metric' || value === 'imperial';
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
      <form className="search-bar" noValidate onSubmit={handleSubmit}>
        <div className="search-bar__row">
          <label className="search-bar__field">
            <span className="search-bar__label">City</span>
            <input
              type="search"
              name="city"
              placeholder="e.g. Berlin"
              autoComplete="off"
              value={city}
              aria-invalid={validationError ? true : undefined}
              aria-describedby={validationError ? `${id}-error` : undefined}
              onChange={(event) => setCity(event.target.value)}
            />
          </label>
          <UnitsSelect value={units} onChange={setUnits} />
          <button type="submit" className="button button--primary" disabled={isLoading}>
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
