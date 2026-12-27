export const STORAGE_KEY = "resolve.cases.v1";
export const BACKUP_SCHEMA_VERSION = 1;

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isNonEmptyString = (value) => typeof value === "string" && value.trim().length > 0;
const isDateString = (value) => typeof value === "string" && value.length > 0 && !Number.isNaN(Date.parse(value));

export function validateCases(value) {
  if (!Array.isArray(value)) return { valid: false, error: "Cases must be an array." };
  const ids = new Set();
  for (const [index, item] of value.entries()) {
    if (!isObject(item)) return { valid: false, error: `Case ${index + 1} must be an object.` };
    if (!isNonEmptyString(item.id) || ids.has(item.id)) return { valid: false, error: `Case ${index + 1} has a missing or duplicate ID.` };
    ids.add(item.id);
    if (!isNonEmptyString(item.title) || !isNonEmptyString(item.createdAt) || !isDateString(item.createdAt) || !isDateString(item.updatedAt)) {
      return { valid: false, error: `Case ${index + 1} has invalid required fields or dates.` };
    }
    if (typeof item.organisation !== "string" || typeof item.summary !== "string") return { valid: false, error: `Case ${index + 1} has invalid text fields.` };
    if (!["open", "waiting", "resolved"].includes(item.status)) return { valid: false, error: `Case ${index + 1} has an unsupported status.` };
    if (!Array.isArray(item.entries)) return { valid: false, error: `Case ${index + 1} has an invalid timeline.` };
    const entryIds = new Set();
    for (const [entryIndex, entry] of item.entries.entries()) {
      if (!isObject(entry) || !isNonEmptyString(entry.id) || entryIds.has(entry.id) || !["note", "evidence", "follow-up", "status"].includes(entry.kind) || typeof entry.text !== "string" || !isDateString(entry.date)) {
        return { valid: false, error: `Case ${index + 1}, timeline entry ${entryIndex + 1} is invalid.` };
      }
      entryIds.add(entry.id);
    }
  }
  return { valid: true, cases: value };
}

export function parseBackup(value) {
  if (!isObject(value) || value.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { valid: false, error: "Unsupported backup format or schema version." };
  }
  const result = validateCases(value.cases);
  if (!result.valid) return result;
  return { valid: true, cases: result.cases };
}

export function readStoredCases(storage) {
  let raw;
  try { raw = storage.getItem(STORAGE_KEY); }
  catch { return { kind: "unavailable", cases: [], error: "Browser storage could not be read. Existing data was not changed." }; }
  if (raw === null) return { kind: "empty", cases: [] };
  try {
    const parsed = JSON.parse(raw);
    const result = validateCases(parsed);
    if (!result.valid) return { kind: "corrupt", cases: [], error: result.error };
    return { kind: "ok", cases: result.cases };
  } catch {
    return { kind: "corrupt", cases: [], error: "Saved data is not valid JSON. It has been left untouched." };
  }
}

export function writeStoredCases(storage, cases) {
  const result = validateCases(cases);
  if (!result.valid) return { ok: false, error: result.error };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(cases));
    return { ok: true };
  } catch {
    return { ok: false, error: "Browser storage is unavailable or full. Export a backup before continuing." };
  }
}

export function createBackup(cases, exportedAt = new Date().toISOString()) {
  const result = validateCases(cases);
  if (!result.valid) throw new Error(result.error);
  return { schemaVersion: BACKUP_SCHEMA_VERSION, exportedAt, caseCount: cases.length, cases };
}

export function restoreBackup(text) {
  let parsed;
  try { parsed = JSON.parse(text); }
  catch { return { valid: false, error: "The selected file is not valid JSON." }; }
  const result = parseBackup(parsed);
  if (!result.valid) return result;
  return { valid: true, cases: result.cases };
}
