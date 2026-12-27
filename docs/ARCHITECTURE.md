# Architecture

## Initial approach

A TypeScript modular monolith. Keep domain rules independent from React, browser storage, and future Android integration. Avoid microservices.

## Layers

- **Domain:** entities, value rules, lifecycle transitions, and domain events.
- **Application:** use cases that coordinate domain operations.
- **Infrastructure:** IndexedDB persistence, export, import, and recovery.
- **Platform:** browser-specific UI, file access, and offline support.

## Proposed source layout

```text
src/
  app/                 # Application composition and UI
  domain/
    cases/             # Case model and lifecycle
    evidence/          # Evidence metadata and provenance
    timeline/          # Chronology entries
    followups/         # Manual actions and reminders
    documents/         # Document drafting
  application/         # Use cases and ports
  infrastructure/
    database/          # IndexedDB implementation and migrations
    export/            # Portable data export
    recovery/          # Validation and restore
  platform/
    web/               # Browser-specific adapters
  styles/
tests/
```

## Persistence

Use IndexedDB for structured records and browser-managed file/blob storage. Define a versioned schema and explicit migrations. Do not treat localStorage as the primary case database.

Browser storage can be cleared, evicted, or lost with the device. The product must communicate this clearly and provide usable export and restore workflows. Local storage is not automatically encrypted at rest; encryption requirements and key recovery must be designed before sensitive production use.

## Offline

The core workflow must not require network access. Add a service worker only after the application shell and cache-update strategy are tested. Do not cache sensitive case data in shared HTTP caches.

## Security and privacy

- No case data sent to external services by default.
- No analytics or telemetry containing case content.
- Validate imported data and file metadata.
- Render user-provided text as text, not trusted HTML.
- Restrict file types and size; handle malformed files safely.
- Avoid secrets in source control.
- Make export, deletion, and restore explicit user actions.
- Keep an inspectable record of material changes where practical.

## Android readiness

Keep domain and application logic platform-independent. Android packaging will be a later delivery layer. Any native bridge must expose only narrowly scoped, user-initiated capabilities and must not provide arbitrary JavaScript access to native functionality.

## Quality gates

- Strict TypeScript.
- Domain and application unit tests.
- Persistence and migration tests.
- Export/import round-trip tests.
- Browser workflow tests.
- Offline, storage failure, and corrupted-import tests.
- Accessibility and responsive layout review.
