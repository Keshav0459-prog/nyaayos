// Session memory for demo-only data. Business records and profile data are never persisted in browser storage.
const values = new Map();

export const transientStorage = {
  getItem(key) { return values.has(key) ? values.get(key) : null; },
  setItem(key, value) { values.set(key, String(value)); },
  removeItem(key) { values.delete(key); },
  clear() { values.clear(); }
};


