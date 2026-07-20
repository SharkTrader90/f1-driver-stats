import './SearchFilter.css';

export default function SearchFilter({ value, onChange, placeholder = 'Search drivers…' }) {
  return (
    <div className="search-filter">
      <label htmlFor="driver-search" className="sr-only">
        Search drivers
      </label>
      <span className="search-filter__icon" aria-hidden="true">🔍</span>
      <input
        id="driver-search"
        type="search"
        className="search-filter__input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck="false"
      />
      {value && (
        <button
          className="search-filter__clear"
          onClick={() => onChange('')}
          aria-label="Clear search"
          type="button"
        >
          ✕
        </button>
      )}
    </div>
  );
}
