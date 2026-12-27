import test from "node:test";
import assert from "node:assert/strict";
import { validateCases, readStoredCases, writeStoredCases, createBackup, restoreBackup } from "../src/app/storage.mjs";

const sample = [{ id: "c1", title: "Insurance claim", organisation: "Insurer", summary: "Claim pending", status: "open", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z", entries: [{ id: "e1", kind: "note", text: "Called support", date: "2026-01-02T00:00:00.000Z" }] }];
function memoryStorage(initial = null) {
  let value = initial;
  return { getItem: () => value, setItem: (_key, next) => { value = next; }, peek: () => value };
}

test("validates current case records", () => assert.equal(validateCases(sample).valid, true));
test("rejects duplicate case IDs", () => assert.equal(validateCases([...sample, ...sample]).valid, false));
test("rejects malformed timeline entries", () => assert.equal(validateCases([{ ...sample[0], entries: [{ id: "x", kind: "other", text: "bad", date: "2026-01-01" }] }]).valid, false));
test("does not convert corrupted stored JSON into writable empty data", () => {
  const storage = memoryStorage("{broken");
  const result = readStoredCases(storage);
  assert.equal(result.kind, "corrupt");
  assert.equal(storage.peek(), "{broken");
});
test("does not overwrite malformed stored structures", () => {
  const storage = memoryStorage(JSON.stringify({ unexpected: true }));
  assert.equal(readStoredCases(storage).kind, "corrupt");
  assert.equal(storage.peek(), JSON.stringify({ unexpected: true }));
});
test("writes only validated records", () => {
  const storage = memoryStorage();
  assert.equal(writeStoredCases(storage, sample).ok, true);
  assert.deepEqual(JSON.parse(storage.peek()), sample);
  assert.equal(writeStoredCases(storage, [{ id: "bad" }]).ok, false);
});
test("exports and restores a versioned backup", () => {
  const backup = createBackup(sample, "2026-01-03T00:00:00.000Z");
  assert.equal(backup.schemaVersion, 1);
  assert.equal(backup.caseCount, 1);
  assert.deepEqual(restoreBackup(JSON.stringify(backup)), { valid: true, cases: sample });
});
test("rejects invalid JSON and unsupported backup versions", () => {
  assert.equal(restoreBackup("{nope").valid, false);
  assert.equal(restoreBackup(JSON.stringify({ schemaVersion: 99, cases: sample })).valid, false);
});
test("rejects duplicate IDs in imported backups", () => {
  const backup = { schemaVersion: 1, exportedAt: "2026-01-03T00:00:00.000Z", caseCount: 2, cases: [...sample, ...sample] };
  assert.equal(restoreBackup(JSON.stringify(backup)).valid, false);
});
