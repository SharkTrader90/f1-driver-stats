import { useState } from 'react';
import './DriverCard.css';

const FLAG_API = 'https://flagcdn.com/w40';

const NATIONALITY_TO_CODE = {
  Afghan: 'af', Albanian: 'al', Algerian: 'dz', Argentine: 'ar',
  Armenian: 'am', Australian: 'au', Austrian: 'at', Azerbaijani: 'az',
  Bahraini: 'bh', Belgian: 'be', Bolivian: 'bo', Brazilian: 'br',
  British: 'gb', Bulgarian: 'bg', Canadian: 'ca', Chilean: 'cl',
  Chinese: 'cn', Colombian: 'co', Croatian: 'hr', Czech: 'cz',
  Danish: 'dk', Dutch: 'nl', Ecuadorian: 'ec', Finnish: 'fi',
  French: 'fr', German: 'de', Greek: 'gr', Hungarian: 'hu',
  Indian: 'in', Indonesian: 'id', Iranian: 'ir', Irish: 'ie',
  Italian: 'it', Japanese: 'jp', Jordanian: 'jo', Kazakhstani: 'kz',
  Malaysian: 'my', Mexican: 'mx', Monegasque: 'mc', Moroccan: 'ma',
  'New Zealander': 'nz', Nigerian: 'ng', Norwegian: 'no', Pakistani: 'pk',
  Peruvian: 'pe', Polish: 'pl', Portuguese: 'pt', Romanian: 'ro',
  Russian: 'ru', 'Saudi Arabian': 'sa', Singaporean: 'sg', Slovak: 'sk',
  'South African': 'za', Spanish: 'es', Swedish: 'se', Swiss: 'ch',
  Thai: 'th', Turkish: 'tr', Ukrainian: 'ua', Uruguayan: 'uy',
  Venezuelan: 've', Vietnamese: 'vn', American: 'us',
};

function getFlagUrl(nationality) {
  const code = NATIONALITY_TO_CODE[nationality];
  return code ? `${FLAG_API}/${code}.png` : null;
}

/**
 * DriverCard receives all data as props — no internal fetching.
 * props:
 *   driver  — raw Jolpica driver object
 *   stats   — { debut, podiums } | null (null = still loading)
 *   photo   — string url | null (null = no photo) | undefined (= still loading)
 */
export default function DriverCard({ driver, stats, photo }) {
  const [imgError, setImgError] = useState(false);

  const flagUrl = getFlagUrl(driver.nationality);
  const fullName = `${driver.givenName} ${driver.familyName}`;

  // photo === undefined means "not yet fetched"; null means "fetched, none found"
  const photoLoading = photo === undefined;
  const showPhoto = !photoLoading && photo !== null && !imgError;

  // stats === null means "not yet fetched"
  const statsLoading = stats === null;

  return (
    <article className="driver-card" aria-label={`Driver stats for ${fullName}`}>
      {/* ── Photo area ── */}
      <div className="driver-card__photo-wrap">
        {photoLoading ? (
          <div className="driver-card__photo-wrap skeleton-box" style={{ height: '100%', width: '100%', borderRadius: 0 }} />
        ) : showPhoto ? (
          <img
            src={photo}
            alt={`Photo of ${fullName}`}
            className="driver-card__photo"
            onError={() => setImgError(true)}
            loading="lazy"
          />
        ) : (
          <div className="driver-card__photo-placeholder" aria-hidden="true">
            <span className="driver-card__initials">
              {driver.givenName[0]}{driver.familyName[0]}
            </span>
          </div>
        )}
        {driver.permanentNumber && (
          <span className="driver-card__number">#{driver.permanentNumber}</span>
        )}
      </div>

      {/* ── Body ── */}
      <div className="driver-card__body">
        <h2 className="driver-card__name">{fullName}</h2>
        {driver.code && (
          <span className="driver-card__code">{driver.code}</span>
        )}

        <ul className="driver-card__stats">
          <li className="driver-card__stat">
            <span className="driver-card__stat-label">Nationality</span>
            <span className="driver-card__stat-value">
              {flagUrl && (
                <img
                  src={flagUrl}
                  alt=""
                  className="driver-card__flag"
                  width="20"
                  height="14"
                />
              )}
              <span>{driver.nationality ?? '—'}</span>
            </span>
          </li>

          <li className="driver-card__stat">
            <span className="driver-card__stat-label">Date of Birth</span>
            <span className="driver-card__stat-value">
              <span>
                {driver.dateOfBirth
                  ? new Date(driver.dateOfBirth).toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })
                  : '—'}
              </span>
            </span>
          </li>

          <li className="driver-card__stat">
            <span className="driver-card__stat-label">F1 Debut</span>
            <span className="driver-card__stat-value">
              {statsLoading
                ? <span className="skeleton-inline" />
                : <span>{stats?.debut ?? '—'}</span>}
            </span>
          </li>

          <li className="driver-card__stat">
            <span className="driver-card__stat-label">Podiums</span>
            <span className="driver-card__stat-value driver-card__podiums">
              {statsLoading
                ? <span className="skeleton-inline" />
                : <span>🏆 {stats?.podiums ?? 0}</span>}
            </span>
          </li>
        </ul>

        {driver.url && (
          <a
            href={driver.url}
            target="_blank"
            rel="noopener noreferrer"
            className="driver-card__wiki-link"
            aria-label={`Wikipedia page for ${fullName}`}
          >
            Wikipedia ↗
          </a>
        )}
      </div>
    </article>
  );
}
