import { Injectable } from '@angular/core';

const KEY_CURRENT = 'compare_current_ids_v2';
const KEY_SAVED = 'compare_saved_sets_v1';

export interface SavedComparisonSet {
  id: string;          // unique id
  name: string;        // user friendly name
  carIds: string[];
  createdAt: string;   // ISO string
}

@Injectable({ providedIn: 'root' })
export class ComparisonStorageService {
  // ----- Current selection (2-3 cars) -----
  loadCurrent(): string[] {
    // Backward compatibility: try old key too
    const old = this.safeReadArray('compare_ids_v1');
    if (old.length) return old;

    return this.safeReadArray(KEY_CURRENT);
  }

  saveCurrent(ids: string[]) {
    localStorage.setItem(KEY_CURRENT, JSON.stringify(ids));
  }

  clearCurrent() {
    localStorage.removeItem(KEY_CURRENT);
    localStorage.removeItem('compare_ids_v1'); // clear old key too
  }

  // ----- Saved sets (multiple comparisons) -----
  listSaved(): SavedComparisonSet[] {
    try {
      const raw = localStorage.getItem(KEY_SAVED);
      const arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return [];
      return arr
        .filter(x => x && typeof x === 'object')
        .map(x => ({
          id: String(x.id || ''),
          name: String(x.name || 'Saved comparison'),
          carIds: Array.isArray(x.carIds) ? x.carIds.filter((y: any) => typeof y === 'string') : [],
          createdAt: String(x.createdAt || new Date().toISOString()),
        }))
        .filter(x => x.id && x.carIds.length);
    } catch {
      return [];
    }
  }

  saveSet(name: string, carIds: string[]) {
    const sets = this.listSaved();
    const id = crypto?.randomUUID ? crypto.randomUUID() : String(Date.now());
    sets.unshift({
      id,
      name: (name || 'Saved comparison').trim(),
      carIds: [...carIds],
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem(KEY_SAVED, JSON.stringify(sets.slice(0, 30))); // keep last 30
  }

  deleteSet(id: string) {
    const sets = this.listSaved().filter(s => s.id !== id);
    localStorage.setItem(KEY_SAVED, JSON.stringify(sets));
  }

  private safeReadArray(key: string): string[] {
    try {
      const raw = localStorage.getItem(key);
      const ids = raw ? JSON.parse(raw) : [];
      return Array.isArray(ids) ? ids.filter(x => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }
}
