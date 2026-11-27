# GitHub Mermaid patterns

GitHub renders Mermaid fenced blocks in Markdown. Keep diagrams small, label edges, and follow the diagram with one sentence explaining the point.

## Portfolio map

```mermaid
flowchart LR
    Profile[Profile README] --> Selected[Selected projects]
    Profile --> Routes[Portfolio routes]
    Routes --> Catalog[Starred catalog]
    Routes --> Skills[Skills and frameworks]
    Routes --> Systems[Systems and infrastructure]
```

## Repository README flow

```mermaid
flowchart LR
    Source[Source] --> Test[Test]
    Test --> Docs[README and docs]
    Docs --> Release[Release or handoff]
```

## Rules

- Keep labels short and meaningful.
- Do not use diagrams for a simple three-item list.
- Do not place secrets, private URLs, or operational credentials in diagram labels.
- Confirm the rendered GitHub preview before treating a diagram as shipped.
