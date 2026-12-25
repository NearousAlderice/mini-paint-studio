import type { SavedScheme } from '../types';

const STORAGE_KEY = 'mini-paint-studio:schemes:v1';

export function loadSavedSchemes(): SavedScheme[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedScheme[]) : [];
  } catch {
    return [];
  }
}

export function persistSavedSchemes(schemes: SavedScheme[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(schemes));
  } catch {
    // Handle quota exceeded gracefully by keeping most recent schemes
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(schemes.slice(0, 6))
      );
    } catch {
      // Ignore if storage is disabled
    }
  }
}
