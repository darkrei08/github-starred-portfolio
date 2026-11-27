# Custom starred repository lists

## Goal

Provide a local, accessible portfolio browser for the authenticated user's starred repository snapshot, with personal lists that organize repositories without mutating the starred inventory.

## Acceptance criteria

- A user can create, edit, and delete a named list.
- A list can carry category, type, and macro-topic metadata.
- A user can assign and unassign starred repositories to a list.
- The app can show all starred repositories and a list-specific view.
- Deleting a list never deletes a starred repository.
- The no-list view continues to show the complete starred snapshot.
- Existing or malformed local data is handled safely.
- Empty and error states are visible and actionable.
- Relevant behavior is covered by deterministic tests.

## Non-goals

- No GitHub write API for starring or un-starring repositories.
- No server-side storage or credential handling.
- No claim that browser-local lists synchronize across devices.
