import DriverCard from './DriverCard';
import './DriverList.css';

export default function DriverList({ drivers, statsMap, photosMap, loading, error }) {
  if (error) {
    return (
      <div className="driver-list__message driver-list__error" role="alert">
        <span className="driver-list__error-icon">⚠️</span>
        <p>Failed to load drivers: {error}</p>
        <p className="driver-list__error-hint">Check your connection and try selecting a season again.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="driver-list" aria-busy="true" aria-label="Loading drivers">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="driver-card driver-card--skeleton" aria-hidden="true">
            <div className="driver-card__photo-wrap skeleton-box" />
            <div className="driver-card__body">
              <div className="skeleton-line skeleton-line--wide" />
              <div className="skeleton-line skeleton-line--medium" />
              <div className="driver-card__stats">
                <div className="skeleton-line skeleton-line--narrow" />
                <div className="skeleton-line skeleton-line--narrow" />
                <div className="skeleton-line skeleton-line--narrow" />
                <div className="skeleton-line skeleton-line--narrow" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (drivers.length === 0) {
    return (
      <div className="driver-list__message" role="status">
        <p>No drivers found matching your search.</p>
      </div>
    );
  }

  return (
    <ul className="driver-list" role="list" aria-label="F1 drivers">
      {drivers.map((driver) => (
        <li key={driver.driverId} role="listitem">
          <DriverCard
            driver={driver}
            stats={statsMap[driver.driverId] ?? null}
            photo={driver.driverId in photosMap ? photosMap[driver.driverId] : undefined}
          />
        </li>
      ))}
    </ul>
  );
}
