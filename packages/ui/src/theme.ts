export type ThemeId = 'light' | 'dark';
export type Direction = 'ltr' | 'rtl';

export interface DisplayPrefs {
  theme: ThemeId;
  /** Solid mode: no glass or blur. For thin clients, VDI and reduced transparency. */
  solid: boolean;
}

const KEY = 'medx.display';

/** Per-browser display preference (theme, solid mode). Never clinical data. */
export function loadDisplayPrefs(defaults: DisplayPrefs = { theme: 'light', solid: false }): DisplayPrefs {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<DisplayPrefs>;
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      solid: Boolean(parsed.solid),
    };
  } catch {
    return defaults;
  }
}

export function saveDisplayPrefs(p: DisplayPrefs): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable: preference lasts for this page only */
  }
}

/** Applies theme, solid mode, language and direction to <html>. */
export function applyDocumentPrefs(p: DisplayPrefs & { lang: string; dir: Direction }): void {
  const el = document.documentElement;
  el.dataset.theme = p.theme;
  el.classList.toggle('mx-solid', p.solid);
  el.lang = p.lang;
  el.dir = p.dir;
}
