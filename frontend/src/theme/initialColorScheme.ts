export const COLOR_MODE_STORAGE_KEY = 'color-mode';
export const COLOR_SCHEME_ATTRIBUTE = 'data-color-scheme';

const DARK_DEVICE_QUERY = '(prefers-color-scheme: dark)';

function readStoredColorMode(): string | null {
  try {
    return localStorage.getItem(COLOR_MODE_STORAGE_KEY);
  } catch {
    // Some browsers block storage in private mode. The device setting still applies.
    return null;
  }
}

/** Runs before the first render, so dark mode never starts with a flash of light colors. */
export function applyInitialColorScheme() {
  const storedColorMode = readStoredColorMode();
  const isDark =
    storedColorMode === 'dark' ||
    (storedColorMode !== 'light' && window.matchMedia(DARK_DEVICE_QUERY).matches);

  document.documentElement.setAttribute(COLOR_SCHEME_ATTRIBUTE, isDark ? 'dark' : 'light');
}
