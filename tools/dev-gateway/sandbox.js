// What the gateway lets a game page do: the iframe `sandbox` / `allow` attributes and the
// CSP of game responses, built from the manifest's `ui` (plan 3-4 #3). The same tokens go into
// both places: a CSP `sandbox` only ever narrows the iframe attribute, so they must agree.
// allow-same-origin, allow-top-navigation and allow-popups are never produced, whatever `ui` says.
export const BASE_SANDBOX = ['allow-scripts', 'allow-forms'];
export const NEVER_ALLOWED = ['allow-same-origin', 'allow-top-navigation', 'allow-top-navigation-by-user-activation', 'allow-popups', 'allow-popups-to-escape-sandbox'];

/** @param {{modals?: boolean, pointer_lock?: boolean, downloads?: boolean}} [ui] */
export function sandboxTokens(ui = {}) {
  const tokens = [...BASE_SANDBOX];
  if (ui && ui.modals === true) tokens.push('allow-modals');
  if (ui && ui.pointer_lock === true) tokens.push('allow-pointer-lock');
  if (ui && ui.downloads === true) tokens.push('allow-downloads');
  return tokens;
}

export const iframeSandbox = (ui) => sandboxTokens(ui).join(' ');
export const iframeAllow = (ui) => (ui && ui.fullscreen === true ? 'fullscreen' : null);

/** CSP of every game response (same text as the app's gateway, plus the ui tokens). */
export function gameCsp(origin, ui) {
  return `sandbox ${iframeSandbox(ui)}; default-src ${origin} data: blob:; script-src ${origin} 'unsafe-inline' blob:; `
    + `style-src ${origin} 'unsafe-inline'; connect-src ${origin} ${origin.replace(/^http/, 'ws')}; base-uri 'none'; `
    + `frame-ancestors ${origin}; form-action ${origin}`;
}

/** CSP of the run page (parent of the game iframe). */
export const RUN_PAGE_CSP = "default-src 'none'; frame-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'";
