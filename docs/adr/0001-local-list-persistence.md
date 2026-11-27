# ADR-0001: Persist custom lists locally

- Status: accepted
- Date: 2026-11-27

## Decision

Store list metadata and repository assignments in browser `localStorage`, separate from the generated starred-repository snapshot. A list contains a stable id, name, description, category, type, macro topic, and repository full names. Removing a list removes only its assignment record; it never mutates the starred snapshot.

## Rationale

The first version is a personal portfolio browser with no server or remote write requirement. Browser-local persistence keeps the app dependency-free and avoids handling GitHub credentials. A normalized assignment boundary makes malformed or stale local data recoverable and preserves the no-list view.

## Consequences

- Lists are device/browser-local until an export/import feature is deliberately designed.
- Refreshing the starred snapshot can remove stale assignments from display without deleting the list itself.
- A future sync service can replace the storage adapter without changing the list model.
