const DEFAULT_API_URL = 'https://amtechev.com/api';

/**
 * Validate and enforce HTTPS for external URLs before opening or rendering.
 * Allows http://localhost and http://10.0.2.2 only in development mode.
 */
export function sanitizeUrl(rawUrl, { isDev = false } = {}) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    if (
      isDev &&
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' ||
        parsed.hostname === '127.0.0.1' ||
        parsed.hostname === '10.0.2.2')
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Resolve API base URL safely, falling back to production HTTPS if invalid.
 */
export function resolveSafeApiUrl(envUrl, { isDev = false } = {}) {
  return sanitizeUrl(envUrl, { isDev }) || DEFAULT_API_URL;
}

/**
 * Escape HTML special characters to prevent XSS inside WebView HTML templates.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Basic validation for login identifier (email or Malaysian/international phone).
 */
export function isValidLoginIdentifier(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed.length < 5 || trimmed.length > 120) return false;
  if (trimmed.includes('@')) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  }
  const digits = trimmed.replace(/[\s\-+()]/g, '');
  return /^\d{8,15}$/.test(digits);
}
