// Headers the production game origin sends (plan §2 S3). The dev shell uses the
// same values so a game that works here works in the app.
export const IFRAME_SANDBOX = 'allow-scripts allow-forms';

export function gameCsp(shellOrigin) {
  return [
    `sandbox ${IFRAME_SANDBOX}`,
    "default-src 'self' data: blob:",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "connect-src 'none'",
    `frame-ancestors ${shellOrigin}`,
    "object-src 'none'",
    "base-uri 'none'",
  ].join('; ');
}

/**
 * All headers for a game file response. Access-Control-Allow-Origin is needed:
 * the sandboxed page has an opaque origin, and module scripts and fonts are
 * fetched in CORS mode, so without it `<script type="module">` does not load.
 */
export function gameHeaders(shellOrigin) {
  return {
    'Content-Security-Policy': gameCsp(shellOrigin),
    'Access-Control-Allow-Origin': '*',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Cache-Control': 'no-store',
  };
}
