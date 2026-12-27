import { useEffect, useMemo, useRef, useState } from "react";
import type { CaseRecord, Entry } from "./storage.mjs";
import { createBackup, readStoredCases, restoreBackup, writeStoredCases } from "./storage.mjs";

const today = () => new Date().toISOString().slice(0, 10);
const makeId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
function getBrowserStorage(): Storage {\n  try { return window.localStorage; }\n  catch { return { getItem() { throw new Error("Storage unavailable"); }, setItem() { throw new Error("Storage unavailable"); }, removeItem() {}, clear() {}, key() { return null; }, get length() { return 0; } }; }\n}\nconst initialStorage = readStoredCases(getBrowserStorage());

function downloadBackup(cases: CaseRecord[]) {
  const blob = new Blob([JSON.stringify(createBackup(cases), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `resolve-backup-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function App() {
  const [cases, setCases] = useState<CaseRecord[]>(initialStorage.cases);
  const [storageKind, setStorageKind] = useState(initialStorage.kind);
  const [storageMessage, setStorageMessage] = useState(initialStorage.error ?? "");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState(""); const [organisation, setOrganisation] = useState(""); const [summary, setSummary] = useState("");
  const [entryText, setEntryText] = useState(""); const [entryKind, setEntryKind] = useState<Entry["kind"]>("note");
  const [query, setQuery] = useState(""); const [showNew, setShowNew] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (storageKind === "corrupt" || storageKind === "unavailable") return;
    const result = writeStoredCases(getBrowserStorage(), cases);
    if (!result.ok) { setStorageMessage(result.error); setStorageKind("unavailable"); }
    else setStorageMessage("");
  }, [cases, storageKind]);
  const selected = cases.find(c => c.id === selectedId) ?? null;
  const visible = useMemo(() => cases.filter(c => `${c.title} ${c.organisation} ${c.summary}`.toLowerCase().includes(query.toLowerCase())), [cases, query]);
  function createCase(e: React.FormEvent) {
    e.preventDefault(); if (!title.trim()) return;
    const now = new Date().toISOString(); const item: CaseRecord = { id: makeId(), title: title.trim(), organisation: organisation.trim(), summary: summary.trim(), status: "open", createdAt: now, updatedAt: now, entries: [] };
    setCases(prev => [item, ...prev]); setSelectedId(item.id); setTitle(""); setOrganisation(""); setSummary(""); setShowNew(false);
  }
  function addEntry(e: React.FormEvent) {
    e.preventDefault(); if (!selected || !entryText.trim()) return;
    const entry: Entry = { id: makeId(), kind: entryKind, text: entryText.trim(), date: new Date().toISOString() };
    setCases(prev => prev.map(c => c.id === selected.id ? { ...c, entries: [entry, ...c.entries], updatedAt: entry.date } : c)); setEntryText("");
  }
  function changeStatus(status: CaseRecord["status"]) {
    if (!selected) return; const now = new Date().toISOString();
    const entry: Entry = { id: makeId(), kind: "status", text: `Status changed to ${status}`, date: now };
    setCases(prev => prev.map(c => c.id === selected.id ? { ...c, status, updatedAt: now, entries: [entry, ...c.entries] } : c));
  }
  async function importBackup(file?: File) {
    if (!file) return;
    try {
      const result = restoreBackup(await file.text());
      if (!result.valid) { setStorageMessage(`Restore rejected: ${result.error}`); return; }
      const accepted = window.confirm(`Restore ${result.cases.length} case(s)? This replaces the cases currently shown in Resolve.`);
      if (!accepted) return;
      setCases(result.cases); setSelectedId(null); setShowNew(false); setStorageKind("ok"); setStorageMessage("Backup restored. Export a fresh backup after checking your records.");
    } catch { setStorageMessage("The selected backup could not be read. No records were changed."); }
    finally { if (importRef.current) importRef.current.value = ""; }
  }
  return <main className="app-shell">
    <header className="topbar"><a className="brand" href="#" onClick={e => { e.preventDefault(); setSelectedId(null); }}>resolve<span>.</span></a><div className="top-actions"><span className="local-label"><i/> Stored on this device</span><button className="button secondary small" onClick={() => downloadBackup(cases)} disabled={!cases.length}>Export backup</button><button className="button secondary small" onClick={() => importRef.current?.click()}>Restore backup</button><input ref={importRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Choose Resolve backup" onChange={e => void importBackup(e.target.files?.[0])}/></div></header>
    {storageMessage && <div className={`storage-alert ${storageKind === "corrupt" || storageKind === "unavailable" ? "warning" : ""}`} role="alert"><strong>{storageKind === "corrupt" ? "Saved data needs attention." : storageKind === "unavailable" ? "Storage warning." : "Backup status."}</strong> {storageMessage} {storageKind === "corrupt" && "Do not clear browser data. Restore a known-good Resolve backup to replace the damaged local record."}</div>}
    <section className="intro-row"><div><p className="eyebrow">Your case workspace</p><h1>Bring the problem into focus.</h1><p className="subhead">Keep the facts, evidence and next steps together. Work through one situation at a time.</p></div><div className="intro-mark" aria-hidden="true">R.</div></section>
    <div className="workspace">
      <aside className="case-sidebar"><div className="sidebar-heading"><h2>Your cases <span>{cases.length}</span></h2><button className="button primary small" disabled={storageKind === "corrupt"} onClick={() => { setShowNew(v => !v); setSelectedId(null); }}>＋ New case</button></div>
        <input className="search" aria-label="Search cases" placeholder="Search your cases" value={query} onChange={e => setQuery(e.target.value)}/>
        {showNew && <form className="new-form" onSubmit={createCase}><label>What is this about?<input autoFocus required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Insurance reimbursement"/></label><label>Organisation or person<input value={organisation} onChange={e => setOrganisation(e.target.value)} placeholder="Who is involved?"/></label><label>Short situation summary<textarea value={summary} onChange={e => setSummary(e.target.value)} placeholder="What happened? What do you need?" rows={3}/></label><div className="form-actions"><button type="button" className="button secondary small" onClick={() => setShowNew(false)}>Cancel</button><button className="button primary small" type="submit">Create case</button></div></form>}
        <div className="case-list">{visible.map(c => <button key={c.id} className={`case-item ${selectedId === c.id ? "active" : ""}`} onClick={() => { setSelectedId(c.id); setShowNew(false); }}><span className={`status-dot ${c.status}`}/><span className="case-copy"><strong>{c.title}</strong><small>{c.organisation || "No organisation added"}</small><small>{c.entries.length} updates · {new Date(c.updatedAt).toLocaleDateString()}</small></span><span className="chevron">›</span></button>)}
          {!visible.length && <p className="empty-list">{cases.length ? "No cases match that search." : "Your cases will appear here. Start with one situation."}</p>}</div>
      </aside>
      <section className="detail-panel">
        {selected ? <><div className="detail-header"><div><p className="eyebrow">Case record</p><h2>{selected.title}</h2><p className="muted">{selected.organisation || "No organisation or contact recorded"}</p></div><select aria-label="Case status" disabled={storageKind === "corrupt"} value={selected.status} onChange={e => changeStatus(e.target.value as CaseRecord["status"])}><option value="open">Open</option><option value="waiting">Waiting</option><option value="resolved">Resolved</option></select></div>
          {selected.summary && <div className="summary-card"><h3>Situation summary</h3><p>{selected.summary}</p></div>}
          <div className="activity-heading"><h3>Case record</h3><span>{selected.entries.length} entries</span></div>
          <form className="entry-form" onSubmit={addEntry}><label className="sr-only" htmlFor="entry-kind">Entry type</label><select id="entry-kind" value={entryKind} onChange={e => setEntryKind(e.target.value as Entry["kind"])}><option value="note">Note / update</option><option value="evidence">Evidence reference</option><option value="follow-up">Follow-up action</option></select><textarea aria-label="Write a case update" value={entryText} onChange={e => setEntryText(e.target.value)} placeholder={entryKind === "evidence" ? "Describe the document or evidence and where it is stored. Avoid uploading sensitive files here." : entryKind === "follow-up" ? "What needs to happen next, and who is responsible?" : "Record what happened, what was said, or what you learned…"} rows={3}/><div className="entry-bottom"><span>Record facts clearly. Separate what you know from what you suspect.</span><button className="button primary small" type="submit" disabled={!entryText.trim() || storageKind === "corrupt"}>Add to record</button></div></form>
          <div className="timeline">{selected.entries.map(entry => <article className="timeline-entry" key={entry.id}><span className={`entry-icon ${entry.kind}`}>{entry.kind === "evidence" ? "▤" : entry.kind === "follow-up" ? "↗" : entry.kind === "status" ? "●" : "✎"}</span><div><div className="entry-meta"><strong>{entry.kind === "note" ? "Note" : entry.kind === "evidence" ? "Evidence reference" : entry.kind === "follow-up" ? "Follow-up" : "Status update"}</strong><time>{new Date(entry.date).toLocaleString()}</time></div><p>{entry.text}</p></div></article>)}
            {!selected.entries.length && <div className="empty-timeline"><span>✎</span><strong>No updates yet</strong><p>Add the first note, evidence reference or follow-up action to start the record.</p></div>}</div>
          <p className="created-note">Created {new Date(selected.createdAt).toLocaleDateString()} · Updated {new Date(selected.updatedAt).toLocaleString()}</p>
        </> : <div className="welcome-panel"><div className="welcome-icon">R.</div><p className="eyebrow">One step at a time</p><h2>{cases.length ? "Choose a case to continue." : "Start with the situation."}</h2><p>{cases.length ? "Select a case on the left to review its timeline, record an update or plan a follow-up." : "Create a case to capture what happened, who is involved and what needs to happen next."}</p><button className="button primary" disabled={storageKind === "corrupt"} onClick={() => setShowNew(true)}>＋ Create your first case</button></div>}
      </section>
    </div>
    <footer className="app-footer"><span>Resolve · Private workspace</span><span>Data stays in this browser on this device. Browser storage is not encrypted. Export backups regularly and keep them somewhere private.</span><span>Resolve helps organise information; it is not legal representation and cannot guarantee an outcome.</span></footer>
  </main>;
}
