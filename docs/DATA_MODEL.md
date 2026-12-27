# Data Model — Initial Proposal

All records are local to the user's device in v0.1. IDs are stable opaque identifiers. Timestamps use ISO 8601 UTC strings. Schema changes require versioned migrations.

## Case

- id
- title
- problemStatement
- desiredOutcome
- status: active | waiting | resolved | closed
- createdAt
- updatedAt
- closedAt (optional)

## Party

- id
- caseId
- name
- role
- organisation (optional)
- contactDetails (optional; user-entered)

## Fact record

- id
- caseId
- statement
- classification: verified_fact | user_account | interpretation | allegation | unknown
- sourceEvidenceIds
- createdAt
- updatedAt

## Evidence item

- id
- caseId
- title
- description
- source
- observedAt (optional)
- receivedAt (optional)
- fileName (optional)
- mediaType (optional)
- blob reference (optional)
- createdAt

Evidence metadata must not imply authenticity or independent verification. Preserve the user's description of origin and any validation status separately.

## Timeline entry

- id
- caseId
- occurredAt
- title
- description
- relatedEvidenceIds
- entryType: event | communication | action | response | commitment
- createdAt

## Follow-up

- id
- caseId
- title
- details
- dueAt (optional)
- status: open | completed | cancelled
- createdAt
- completedAt (optional)

## Document draft

- id
- caseId
- title
- documentType
- body
- createdAt
- updatedAt

## Data portability

An export must include a manifest with schema version, export timestamp, and record counts; all case records; and attached file data or clearly documented references. Restore must validate the full package before modifying existing records. Users must be able to export without a subscription or account.

## Open design decisions

- Encryption at rest and key recovery model.
- Attachment storage limits and graceful quota handling.
- Conflict handling for future multi-device sync.
- Retention and secure deletion expectations.
