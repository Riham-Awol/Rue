// Region helpers (shared client/server).
export const FEATURED_REGIONS = ['ET', 'KE', 'NG', 'ZA', 'EG', 'US', 'GB', 'CA', 'DE', 'FR', 'IN', 'AE', 'AU', 'BR'];

let displayNames;
export function regionName(code) {
  if (!code) return '';
  try {
    displayNames ??= new Intl.DisplayNames(['en'], { type: 'region' });
    return displayNames.of(code.toUpperCase()) || code;
  } catch {
    return code;
  }
}

export const REGION_COOKIE = 'cv_region';
