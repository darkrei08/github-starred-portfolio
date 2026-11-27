# Review rules

- Do not introduce secrets, tokens, private URLs, or copied dotenv content.
- Preserve starred-repository records when lists are edited or deleted.
- Validate persisted list data before using it; malformed local storage must degrade to a safe empty state.
- Keep the no-list view equivalent to the current starred inventory.
- Use accessible headings, labels, focus states, and descriptive links.
- Keep generated catalog output reproducible from the checked-in snapshot and curation overrides.
- Keep scripts bounded to the repository and avoid network writes other than the explicit starred-data refresh command.
