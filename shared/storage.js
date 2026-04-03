import { STORAGE_KEYS, DEFAULT_SETTINGS } from './constants.js';

export async function getAnniversaries() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.ANNIVERSARIES);
  return result[STORAGE_KEYS.ANNIVERSARIES] || [];
}

async function saveAnniversaries(anniversaries) {
  await chrome.storage.local.set({ [STORAGE_KEYS.ANNIVERSARIES]: anniversaries });
}

export async function addAnniversary(data) {
  const anniversaries = await getAnniversaries();
  const now = new Date().toISOString();
  const record = {
    id: crypto.randomUUID(),
    name: data.name, type: data.type,
    lunarMonth: data.lunarMonth, lunarDay: data.lunarDay,
    isLeapMonth: data.isLeapMonth, remindDaysBefore: data.remindDaysBefore,
    note: data.note || '', createdAt: now, updatedAt: now,
  };
  anniversaries.push(record);
  await saveAnniversaries(anniversaries);
  return record;
}

export async function updateAnniversary(id, changes) {
  const anniversaries = await getAnniversaries();
  const index = anniversaries.findIndex((a) => a.id === id);
  if (index === -1) return null;
  const updated = {
    ...anniversaries[index], ...changes,
    id: anniversaries[index].id,
    createdAt: anniversaries[index].createdAt,
    updatedAt: new Date().toISOString(),
  };
  anniversaries[index] = updated;
  await saveAnniversaries(anniversaries);
  return updated;
}

export async function deleteAnniversary(id) {
  const anniversaries = await getAnniversaries();
  const filtered = anniversaries.filter((a) => a.id !== id);
  await saveAnniversaries(filtered);
}

export async function getAnniversary(id) {
  const anniversaries = await getAnniversaries();
  return anniversaries.find((a) => a.id === id) || null;
}

export async function getSettings() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
  return { ...DEFAULT_SETTINGS, ...result[STORAGE_KEYS.SETTINGS] };
}

export async function updateSettings(partial) {
  const current = await getSettings();
  const updated = { ...current, ...partial };
  await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: updated });
  return updated;
}

export async function getAllData() {
  const anniversaries = await getAnniversaries();
  const settings = await getSettings();
  return { anniversaries, settings };
}

export async function importData(data, mode) {
  const anniversaries = data.anniversaries || [];
  const settings = data.settings || {};

  if (mode === 'overwrite') {
    await saveAnniversaries(anniversaries);
    await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: settings });
    return;
  }
  const existing = await getAnniversaries();
  const isDuplicate = (imported) =>
    existing.some((e) =>
      e.name === imported.name && e.type === imported.type &&
      e.lunarMonth === imported.lunarMonth && e.lunarDay === imported.lunarDay &&
      e.isLeapMonth === imported.isLeapMonth
    );
  const newItems = anniversaries.filter((item) => !isDuplicate(item));
  await saveAnniversaries([...existing, ...newItems]);
}
