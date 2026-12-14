function readStoredTheme(storageKey) {
  try {
    const storedTheme = window.localStorage.getItem(storageKey);
    return storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : undefined;
  } catch {
    return undefined;
  }
}

function writeStoredTheme(storageKey, theme) {
  try {
    window.localStorage.setItem(storageKey, theme);
  } catch {
    // Theme switching still works when browser storage is unavailable.
  }
}

function systemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// Step 1: resolve the saved preference, then the configured or system default.
export function initializeTheme(config) {
  const button = document.querySelector('[data-theme-toggle]');
  const label = button?.querySelector('[data-theme-label]');
  const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
  let storedTheme = readStoredTheme(config.storageKey);

  function effectiveTheme() {
    if (storedTheme) return storedTheme;
    return config.default === 'system' ? systemTheme() : config.default;
  }

  function applyTheme() {
    const theme = effectiveTheme();
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    if (button) button.setAttribute('aria-pressed', String(theme === 'dark'));
    if (label) label.textContent = config.labels[theme];

    const themeColor = document.querySelector('meta[name="theme-color"]');
    const configuredColor = config.colors?.[theme];
    if (themeColor && configuredColor) themeColor.content = configuredColor;
  }

  // Step 2: let the user set an explicit preference and keep it between visits.
  button?.addEventListener('click', () => {
    storedTheme = effectiveTheme() === 'dark' ? 'light' : 'dark';
    writeStoredTheme(config.storageKey, storedTheme);
    applyTheme();
  });

  // Step 3: follow operating-system changes until the user chooses a theme.
  colorScheme.addEventListener('change', () => {
    if (!storedTheme && config.default === 'system') applyTheme();
  });

  applyTheme();
}
