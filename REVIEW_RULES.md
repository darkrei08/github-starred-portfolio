# Review rules

- Do not introduce secrets, tokens, private URLs, or copied dotenv content.
- Preserve starred-repository records when lists are edited or deleted.
- Validate persisted list data before using it; malformed local storage must degrade to a safe empty state.
- Keep the no-list view equivalent to the current starred inventory.
- Use accessible headings, labels, focus states, and descriptive links.
- Keep generated catalog output reproducible from the checked-in snapshot, approved list memberships, and curation overrides.
- Keep scripts bounded to the repository; the explicitly requested native-list synchronization may write only the verified GitHub list memberships and must preserve protected lists.
