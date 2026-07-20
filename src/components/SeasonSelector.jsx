import './SeasonSelector.css';

export default function SeasonSelector({ seasons, selected, onChange, loading }) {
  return (
    <div className="season-selector">
      <label htmlFor="season-select" className="season-selector__label">
        Season
      </label>
      <select
        id="season-select"
        className="season-selector__select"
        value={selected}
        onChange={(e) => onChange(e.target.value)}
        disabled={loading || seasons.length === 0}
        aria-label="Select F1 season"
      >
        {seasons.length === 0 && (
          <option value="">Loading seasons…</option>
        )}
        {seasons.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
    </div>
  );
}
