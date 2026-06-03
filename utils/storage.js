import AsyncStorage from '@react-native-async-storage/async-storage';

const DIARY_KEY     = '@cinetrack_diary_v1';
const WATCHLIST_KEY = '@cinetrack_watchlist_v1';

// ─── Diary ────────────────────────────────────────────────────────────────────

export async function getDiary() {
  try {
    const json = await AsyncStorage.getItem(DIARY_KEY);
    return json ? JSON.parse(json) : [];
  } catch {
    return [];
  }
}

export async function saveEntry(entry) {
  try {
    const all = await getDiary();
    const idx = all.findIndex(e => e.id === entry.id);
    if (idx >= 0) all[idx] = entry;
    else all.unshift(entry);
    await AsyncStorage.setItem(DIARY_KEY, JSON.stringify(all));
    return all;
  } catch (err) {
    console.error('saveEntry error', err);
    return null;
  }
}

export async function deleteEntry(id) {
  try {
    const all = await getDiary();
    const updated = all.filter(e => e.id !== id);
    await AsyncStorage.setItem(DIARY_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return null;
  }
}

export function calcOverall(ratings) {
  if (!ratings) return 0;
  const vals = Object.values(ratings).filter(v => v > 0);
  if (!vals.length) return 0;
  return parseFloat((vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(2));
}

// ─── Watchlist ────────────────────────────────────────────────────────────────

export async function getWatchlist() {
  try {
    const json = await AsyncStorage.getItem(WATCHLIST_KEY);
    return json ? JSON.parse(json) : [];
  } catch {
    return [];
  }
}

export async function addToWatchlist(item) {
  try {
    const all = await getWatchlist();
    const exists = all.some(w => w.film.id === item.film.id);
    if (exists) return { error: 'Already in watchlist' };
    all.unshift(item);
    await AsyncStorage.setItem(WATCHLIST_KEY, JSON.stringify(all));
    return all;
  } catch (err) {
    console.error('addToWatchlist error', err);
    return null;
  }
}

export async function removeFromWatchlist(id) {
  try {
    const all = await getWatchlist();
    const updated = all.filter(w => w.id !== id);
    await AsyncStorage.setItem(WATCHLIST_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return null;
  }
}

export async function updateWatchlistItem(item) {
  try {
    const all = await getWatchlist();
    const idx = all.findIndex(w => w.id === item.id);
    if (idx >= 0) all[idx] = item;
    await AsyncStorage.setItem(WATCHLIST_KEY, JSON.stringify(all));
    return all;
  } catch {
    return null;
  }
}
